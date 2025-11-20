/**
 * Файл: admin.js
 * Назначение: Содержит функции администрирования для Telegram WebApp
 * Основные функции: deleteLocation, deleteCourt, updateCourt, updateLocationStatus, updateCourtStatus, createLocation, updateLocation, createCourt
 */

import { createClient } from '@supabase/supabase-js';

// Базовый класс для кэширования, который будет использоваться в функциях администрирования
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

class WebAppAdmin extends BaseCache {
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

  // --- Методы для административных функций ---
  
  async deleteLocation(locationId, initData) {
    try {
      const actualInitData = this.getInitData(initData);
      if (!actualInitData) {
        return { ok: false, error: 'No initData available' };
      }

      // Проверяем, что пользователь является администратором
      const userId = this.extractUserId(actualInitData);
      if (!(await this.isAdmin(String(userId)))) {
        return { ok: false, error: 'Unauthorized' };
      }

      const response = await this.supabase
        .from('locations')
        .delete()
        .eq('id', locationId)
        .select()
        .single();

      if (response.error) {
        // --- MODIFICATION START ---
        console.error('Supabase deleteLocation error:', response.error);
        // --- MODIFICATION END ---
        throw new Error(response.error.message);
      }

      // Очищаем кэш мест
      this.clearCache('locations');

      return { ok: true, location: response.data };
    } catch (error) {
      console.error('Error deleting location:', error);
      return { ok: false, error: error.message };
    }
  }
  
  async deleteCourt(courtId, initData) {
    try {
      const actualInitData = this.getInitData(initData);
      if (!actualInitData) {
        return { ok: false, error: 'No initData available' };
      }

      // Проверяем, что пользователь является администратором
      const userId = this.extractUserId(actualInitData);
      if (!(await this.isAdmin(String(userId)))) {
        return { ok: false, error: 'Unauthorized' };
      }

      const response = await this.supabase
        .from('courts')
        .delete()
        .eq('id', courtId)
        .select(`
          *,
          location:locations(name, address)
        `)
        .single();

      if (response.error) {
        // --- MODIFICATION START ---
        console.error('Supabase deleteCourt error:', response.error);
        // --- MODIFICATION END ---
        throw new Error(response.error.message);
      }

      // Очищаем кэш кортов
      this.clearCache('courts');

      return { ok: true, court: response.data };
    } catch (error) {
      console.error('Error deleting court:', error);
      return { ok: false, error: error.message };
    }
  }
  
  // --- Методы для обновления информации о корте ---
  
  async updateCourt(courtId, updateData, initData) {
    try {
      const actualInitData = this.getInitData(initData);
      if (!actualInitData) {
        return { ok: false, error: 'No initData available' };
      }

      // Проверяем, что пользователь является администратором
      const userId = this.extractUserId(actualInitData);
      if (!(await this.isAdmin(String(userId)))) {
        return { ok: false, error: 'Unauthorized' };
      }

      const response = await this.supabase
        .from('courts')
        .update({ ...updateData, updated_at: new Date().toISOString() })
        .eq('id', courtId)
        .select(`
          *,
          location:locations(name, address)
        `)
        .single();

      if (response.error) {
        // --- MODIFICATION START ---
        console.error('Supabase updateCourt error:', response.error);
        // --- MODIFICATION END ---
        throw new Error(response.error.message);
      }

      // Очищаем кэш кортов
      this.clearCache('courts');

      return { ok: true, court: response.data };
    } catch (error) {
      console.error('Error updating court:', error);
      return { ok: false, error: error.message };
    }
  }
  
  // --- Методы для отключения мест и кортов ---
  
  async updateLocationStatus(locationId, isActive, initData) {
    try {
      const actualInitData = this.getInitData(initData);
      if (!actualInitData) {
        return { ok: false, error: 'No initData available' };
      }

      // Проверяем, что пользователь является администратором
      const userId = this.extractUserId(actualInitData);
      if (!(await this.isAdmin(String(userId)))) {
        return { ok: false, error: 'Unauthorized' };
      }

      const response = await this.supabase
        .from('locations')
        .update({
          is_active: isActive,
          updated_at: new Date().toISOString()
        })
        .eq('id', locationId)
        .select()
        .single();

      if (response.error) {
        throw new Error(response.error.message);
      }

      // Очищаем кэш мест
      this.clearCache('locations');

      return { ok: true, location: response.data };
    } catch (error) {
      console.error('Error updating location status:', error);
      return { ok: false, error: error.message };
    }
  }
  
  async updateCourtStatus(courtId, isActive, initData) {
    try {
      const actualInitData = this.getInitData(initData);
      if (!actualInitData) {
        return { ok: false, error: 'No initData available' };
      }

      // Проверяем, что пользователь является администратором
      const userId = this.extractUserId(actualInitData);
      if (!(await this.isAdmin(String(userId)))) {
        return { ok: false, error: 'Unauthorized' };
      }

      const response = await this.supabase
        .from('courts')
        .update({
          is_active: isActive,
          updated_at: new Date().toISOString()
        })
        .eq('id', courtId)
        .select(`
          *,
          location:locations(name, address)
        `)
        .single();

      if (response.error) {
        throw new Error(response.error.message);
      }

      // Очищаем кэш кортов
      this.clearCache('courts');

      return { ok: true, court: response.data };
    } catch (error) {
      console.error('Error updating court status:', error);
      return { ok: false, error: error.message };
    }
  }

 // --- Методы для работы с местами ---
  
  async createLocation(locationData, initData) {
    try {
      const actualInitData = this.getInitData(initData);
      if (!actualInitData) {
        return { ok: false, error: 'No initData available' };
      }

      // Проверяем, что пользователь является администратором
      const userId = this.extractUserId(actualInitData);
      if (!(await this.isAdmin(String(userId)))) {
        return { ok: false, error: 'Unauthorized' };
      }

      const response = await this.supabase
        .from('locations')
        .insert([locationData])
        .select()
        .single();

      if (response.error) {
        // --- MODIFICATION START ---
        console.error('Supabase createLocation error:', response.error);
        // --- MODIFICATION END ---
        throw new Error(response.error.message);
      }

      // Очищаем кэш мест
      this.clearCache('locations');

      return { ok: true, location: response.data };
    } catch (error) {
      console.error('Error creating location:', error);
      return { ok: false, error: error.message };
    }
  }

 async updateLocation(locationId, updateData, initData) {
    try {
      const actualInitData = this.getInitData(initData);
      if (!actualInitData) {
        return { ok: false, error: 'No initData available' };
      }

      // Проверяем, что пользователь является администратором
      const userId = this.extractUserId(actualInitData);
      if (!(await this.isAdmin(String(userId)))) {
        return { ok: false, error: 'Unauthorized' };
      }

      const response = await this.supabase
        .from('locations')
        .update({ ...updateData, updated_at: new Date().toISOString() })
        .eq('id', locationId)
        .select()
        .single();

      if (response.error) {
        // --- MODIFICATION START ---
        console.error('Supabase updateLocation error:', response.error);
        // --- MODIFICATION END ---
        throw new Error(response.error.message);
      }

      // Очищаем кэш мест
      this.clearCache('locations');

      return { ok: true, location: response.data };
    } catch (error) {
      console.error('Error updating location:', error);
      return { ok: false, error: error.message };
    }
  }

  // --- Методы для работы с кортами ---
  
  async createCourt(courtData, initData) {
    try {
      const actualInitData = this.getInitData(initData);
      if (!actualInitData) {
        return { ok: false, error: 'No initData available' };
      }

      // Проверяем, что пользователь является администратором
      const userId = this.extractUserId(actualInitData);
      if (!(await this.isAdmin(String(userId)))) {
        return { ok: false, error: 'Unauthorized' };
      }

      const response = await this.supabase
        .from('courts')
        .insert([courtData])
        .select(`
          *,
          location:locations(name, address)
        `)
        .single();

      if (response.error) {
        // --- MODIFICATION START ---
        console.error('Supabase createCourt error:', response.error);
        // --- MODIFICATION END ---
        throw new Error(response.error.message);
      }

      // Очищаем кэш кортов
      this.clearCache('courts');

      return { ok: true, court: response.data };
    } catch (error) {
      console.error('Error creating court:', error);
      return { ok: false, error: error.message };
    }
  }
}

// Создаем экземпляр WebAppAdmin
export const webAppAdmin = new WebAppAdmin();

// Хук для использования WebAppAdmin
export const useWebAppAdmin = () => {
  return webAppAdmin;
};