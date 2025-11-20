/**
 * Файл: userManagement.js
 * Назначение: Содержит функции управления пользователями для Telegram WebApp
 * Основные функции: getUser, updateUser, getUsersForPartners, updateUserNtrpLevel
 */

import { createClient } from '@supabase/supabase-js';

// Базовый класс для кэширования, который будет использоваться в функциях управления пользователями
class BaseCache {
  constructor() {
    this.cache = new Map();
    this.cacheTimeouts = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 минут для динамических данных
    this.staticCacheTimeout = 60 * 1000; // 1 час для статических данных
  }

  // Внутренний метод для кэширования данных
  setCache(key, data, isStatic = false) {
    this.cache.set(key, data);
    
    // Удаляем старый таймер, если он был
    if (this.cacheTimeouts.has(key)) {
      clearTimeout(this.cacheTimeouts.get(key));
      this.cacheTimeouts.delete(key);
    }
    
    // Устанавливаем новый таймер для удаления кэша
    const timeout = setTimeout(() => {
      console.debug(`[CACHE] Кэш с ключом "${key}" истек и был удален`);
      this.cache.delete(key);
      this.cacheTimeouts.delete(key);
    }, isStatic ? this.staticCacheTimeout : this.cacheTimeout);

    console.debug(`[CACHE] Сохранен кэш с ключом "${key}", время жизни: ${isStatic ? this.staticCacheTimeout : this.cacheTimeout}ms`);
    
    this.cacheTimeouts.set(key, timeout);
  }

  // Внутренний метод для получения данных из кэша
  getCache(key) {
    const data = this.cache.get(key);
    if (data) {
      console.debug(`[CACHE] Найден кэш для ключа "${key}"`);
    } else {
      console.debug(`[CACHE] Кэш для ключа "${key}" не найден`);
    }
    return data;
  }

  // Внутренний метод для очистки кэша
  clearCache(pattern) {
    if (pattern) {
      // Очищаем кэш по шаблону
      let clearedCount = 0;
      for (const key of this.cache.keys()) {
        if (key.includes(pattern)) {
          this.cache.delete(key);
          if (this.cacheTimeouts.has(key)) {
            clearTimeout(this.cacheTimeouts.get(key));
            this.cacheTimeouts.delete(key);
          }
          console.debug(`[CACHE] Удален кэш с ключом "${key}" по шаблону "${pattern}"`);
          clearedCount++;
        }
      }
      console.debug(`[CACHE] Очищено ${clearedCount} элементов по шаблону "${pattern}"`);
    } else {
      // Очищаем весь кэш
      const totalItems = this.cache.size;
      this.cache.clear();
      for (const timeout of this.cacheTimeouts.values()) {
        clearTimeout(timeout);
      }
      this.cacheTimeouts.clear();
      console.debug(`[CACHE] Очищен весь кэш, удалено ${totalItems} элементов`);
    }
  }
}

class WebAppUserManagement extends BaseCache {
  constructor() {
    super();
  }

  get supabase() {
    if (!this._supabase) {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      
      if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error('Supabase URL и/или ANON ключ не заданы в переменных окружения. Убедитесь, что VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY определены в .env файле.');
      }
      
      this._supabase = createClient(supabaseUrl, supabaseAnonKey);
    }
    return this._supabase;
  }

  // Внутренний метод для получения initData
  getInitData(initData) {
    return initData || sessionStorage.getItem('telegramInitData') || null;
  }

  // Проверка, является ли пользователь администратором
 async isAdmin(userId) {
    // Проверяем, является ли пользователь администратором через базу данных
    if (!userId) return false;
    
    try {
      const response = await this.supabase
        .from('users')
        .select('is_admin')
        .eq('id', userId)
        .single();
        
      if (response.error) {
        console.error('Error checking admin status:', response.error);
        return false;
      }
      
      return response.data?.is_admin === true;
    } catch (error) {
      console.error('Error in isAdmin check:', error);
      return false;
    }
  }

  extractUserId(initData) {
    if (!initData) return null;
    
    try {
      // First, try to parse as URLSearchParams (common for browser widget)
      const params = Object.fromEntries(new URLSearchParams(initData));
      
      // Try to get user object from params
      const userParam = params.user;
      if (userParam) {
        try {
          // For WebApp, the user param might be URL-encoded JSON
          const userObj = JSON.parse(decodeURIComponent(userParam));
          if (userObj.id) {
            return userObj.id;
          }
        } catch (jsonParseError) {
          // If it's not JSON, it might be a raw ID
          return userParam;
        }
      }
      
      // Try other possible fields in URL format
      const userIdFromParams = params["id"] || params["user_id"] || params["user.id"];
      if (userIdFromParams) {
        return userIdFromParams;
      }
      
      // If URLSearchParams didn't work, try parsing as JSON (for some WebApp formats)
      try {
        const initDataObj = JSON.parse(decodeURIComponent(initData));
        if (initDataObj.user && initDataObj.user.id) {
          return initDataObj.user.id;
        }
        if (initDataObj.id) {
          return initDataObj.id;
        }
      } catch (jsonError) {
        // If it's not JSON, continue with other methods
      }
    } catch (e) {
      console.error('Error extracting user ID:', e);
      return null;
    }
    
    return null; // Возвращаем null, если ничего не найдено
  }

  // --- Методы для работы с пользователями ---
  
  async getUser(initData) {
    const actualInitData = this.getInitData(initData);
    if (!actualInitData) {
      return { ok: false, error: 'No initData available' };
    }
    
    const userId = this.extractUserId(actualInitData);
    const cacheKey = `user_${userId}`;
    const cached = this.getCache(cacheKey);
    
    if (cached) {
      console.debug('[CACHE] Возвращаем пользователя из кэша');
      return { ok: true, user: cached };
    }

    console.debug('[CACHE] Запрашиваем пользователя из API');
    try {
      const response = await this.supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (response.error) {
        throw new Error(response.error.message);
      }

      // Clean invalid NTRP level values when fetching user data
      const userData = response.data;
      if (userData && userData.ntrp_level) {
        const numericLevel = Number(userData.ntrp_level);
        if (isNaN(numericLevel) || numericLevel < 1.0 || numericLevel > 7.0) {
          console.warn(`Invalid NTRP level detected for user ${userData.id}: ${userData.ntrp_level}. This will be cleaned on next update.`);
          // Don't modify the data here, but log the issue for awareness
        }
      }

      this.setCache(cacheKey, response.data);
      console.debug('[CACHE] Пользователь сохранен в кэш');
      return { ok: true, user: response.data };
    } catch (error) {
      console.error('Error fetching user:', error);
      return { ok: false, error: error.message };
    }
  }

 async updateUser(userId, updateData, initData) {
    try {
      const actualInitData = this.getInitData(initData);
      if (!actualInitData) {
        return { ok: false, error: 'No initData available' };
      }

      // Проверяем, что пользователь обновляет только свои данные
      const currentUserId = this.extractUserId(actualInitData);
      const currentUserIdStr = String(currentUserId);
      const userIdStr = String(userId);
      if (currentUserIdStr !== userIdStr) {
        return { ok: false, error: 'Unauthorized' };
      }

      // Validate ntrp_level if it's being updated
      if (updateData.ntrp_level !== undefined) {
        console.log('Validating ntrp_level:', updateData.ntrp_level, typeof updateData.ntrp_level);
        if (updateData.ntrp_level !== null && updateData.ntrp_level !== '') {
          const numericLevel = Number(updateData.ntrp_level);
          console.log('Numeric level for validation:', numericLevel);
          if (isNaN(numericLevel) || numericLevel < 1.0 || numericLevel > 7.0) {
            throw new Error(`Invalid NTRP level: ${updateData.ntrp_level}. Valid values are numbers from 1.0 to 7.0`);
          }
          
          // Проверяем, что значение имеет правильный шаг (0.5)
          const multiplied = numericLevel * 2;
          if (!Number.isInteger(multiplied)) {
            throw new Error(`Invalid NTRP level: ${updateData.ntrp_level}. Valid values must be multiples of 0.5 (e.g., 3, 3.5, 4)`);
          }
        } else if (updateData.ntrp_level === null || updateData.ntrp_level === '') {
          console.log('NTRP level is null or empty, allowing update');
        }
      }
      
      // Ensure we don't send invalid ntrp_level values to the database
      const cleanUpdateData = { ...updateData };
      if (cleanUpdateData.ntrp_level !== undefined && cleanUpdateData.ntrp_level !== null && cleanUpdateData.ntrp_level !== '') {
        const numericLevel = Number(cleanUpdateData.ntrp_level);
        if (isNaN(numericLevel) || numericLevel < 1.0 || numericLevel > 7.0) {
          console.warn(`Invalid NTRP level in update: ${cleanUpdateData.ntrp_level}. Removing from update.`);
          delete cleanUpdateData.ntrp_level; // Don't update ntrp_level if it's invalid
        }
      }

      const response = await this.supabase
        .from('users')
        .update({ ...cleanUpdateData, updated_at: new Date().toISOString() })
        .eq('id', userId)
        .select()
        .single();

      if (response.error) {
        // --- MODIFICATION START ---
        console.error('Supabase updateUser error:', response.error);
        // --- MODIFICATION END ---
        throw new Error(response.error.message);
      }

      // Очищаем кэш пользователя
      this.clearCache(`user_${userId}`);
      this.clearCache('partners'); // Обновляем список партнеров, так как может измениться статус поиска партнера
      
      // Сохраняем обновленные данные в кэш
      this.setCache(`user_${userId}`, response.data);

      return { ok: true, user: response.data };
    } catch (error) {
      console.error('Error updating user:', error);
      return { ok: false, error: error.message };
    }
  }

 // --- Методы для обновления NTRP-уровня пользователя ---
  
  async updateUserNtrpLevel(userId, ntrpLevel, initData) {
    try {
      const actualInitData = this.getInitData(initData);
      if (!actualInitData) {
        return { ok: false, error: 'No initData available' };
      }

      // Проверяем, что пользователь обновляет только свои данные или является администратором
      const currentUserId = this.extractUserId(actualInitData);
      const currentUserIdStr = String(currentUserId);
      const userIdStr = String(userId);
      if (currentUserIdStr !== userIdStr) {
        if (!(await this.isAdmin(currentUserIdStr))) {
          return { ok: false, error: 'Unauthorized' };
        }
      }

      // Validate ntrp_level
      console.log('Validating ntrpLevel in updateUserNtrpLevel:', ntrpLevel, typeof ntrpLevel);
      if (ntrpLevel !== null && ntrpLevel !== '') {
        const numericLevel = Number(ntrpLevel);
        console.log('Numeric level for validation in updateUserNtrpLevel:', numericLevel);
        if (isNaN(numericLevel) || numericLevel < 1.0 || numericLevel > 7.0) {
          throw new Error(`Invalid NTRP level: ${ntrpLevel}. Valid values are numbers from 1.0 to 7.0`);
        }
        
        // Проверяем, что значение имеет правильный шаг (0.5)
        const multiplied = numericLevel * 2;
        if (!Number.isInteger(multiplied)) {
          throw new Error(`Invalid NTRP level: ${ntrpLevel}. Valid values must be multiples of 0.5 (e.g., 3, 3.5, 4)`);
        }
      } else if (ntrpLevel === null || ntrpLevel === '') {
        console.log('NTRP level is null or empty in updateUserNtrpLevel, allowing update');
      }
      
      // Clean the ntrpLevel value before updating
      let cleanNtrpLevel = ntrpLevel;
      if (ntrpLevel !== null && ntrpLevel !== '') {
        const numericLevel = Number(ntrpLevel);
        if (isNaN(numericLevel) || numericLevel < 1.0 || numericLevel > 7.0) {
          console.warn(`Invalid NTRP level in updateUserNtrpLevel: ${ntrpLevel}. Converting to null.`);
          cleanNtrpLevel = null; // Set to null instead of throwing to allow graceful degradation
        } else {
          cleanNtrpLevel = numericLevel; // Ensure we store the numeric value
        }
      }

      const response = await this.supabase
        .from('users')
        .update({
          ntrp_level: cleanNtrpLevel,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId)
        .select()
        .single();

      if (response.error) {
        // --- MODIFICATION START ---
        console.error('Supabase updateUserNtrpLevel error:', response.error);
        // --- MODIFICATION END ---
        throw new Error(response.error.message);
      }

      // Очищаем кэш пользователя
      this.clearCache(`user_${userId}`);
      this.clearCache('partners'); // Обновляем список партнеров, так как может измениться NTRP-уровень
      
      // Сохраняем обновленные данные в кэш
      this.setCache(`user_${userId}`, response.data);
      
      return { ok: true, user: response.data };
    } catch (error) {
      console.error('Error updating user NTRP level:', error);
      return { ok: false, error: error.message };
    }
  }

 // --- Методы для работы с пользователями ---
  
  async getUsersForPartners() {
    const cacheKey = 'users_for_partners';
    const cached = this.getCache(cacheKey);
    
    if (cached) {
      console.debug('[CACHE] Возвращаем пользователей-партнеров из кэша');
      return { ok: true, users: cached };
    }

    console.debug('[CACHE] Запрашиваем пользователей-партнеров из API');
    try {
      const response = await this.supabase
        .from('users')
        .select('*')
        .is('ntrp_level', 'not_null') // Только пользователи с указанным уровнем NTRP
        .eq('is_searching_partner', true) // Только ищущие партнера
        .order('ntrp_level');

      if (response.error) {
        throw new Error(response.error.message);
      }

      this.setCache(cacheKey, response.data);
      console.debug('[CACHE] Пользователи-партнеры сохранены в кэш');
      return { ok: true, users: response.data };
    } catch (error) {
      console.error('Error fetching partners:', error);
      return { ok: false, error: error.message };
    }
  }
}

// Создаем экземпляр WebAppUserManagement
export const webAppUserManagement = new WebAppUserManagement();

// Хук для использования WebAppUserManagement
export const useWebAppUserManagement = () => {
  return webAppUserManagement;
};