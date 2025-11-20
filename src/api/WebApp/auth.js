/**
 * Файл: auth.js
 * Назначение: Содержит функции аутентификации и валидации пользователя для Telegram WebApp
 * Основные функции: validateUser, detectLoginType, checkLoginType
 */

import { createClient } from '@supabase/supabase-js';

// Базовый класс для кэширования, который будет использоваться в аутентификационных функциях
class BaseCache {
  constructor() {
    this.cache = new Map();
    this.cacheTimeouts = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 минут для динамических данных
    this.staticCacheTimeout = 60 * 60 * 1000; // 1 час для статических данных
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

class WebAppAuth extends BaseCache {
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

  async validateUser(initData, loginType = null) {
    try {
      // Проверяем подпись initData на клиенте (основная проверка происходит на сервере)
      if (!initData) {
        return { ok: false, error: 'No initData provided' };
      }

      // Определяем тип входа, если не указан
      if (!loginType) {
        loginType = this.detectLoginType();
      }

      // Вызываем наш Vercel API маршрут для валидации
      const response = await fetch('/api/auth/telegram', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          initData,
          loginType
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Validation failed');
      }

      // Сохраняем пользователя в кэш
      const extractedUserId = this.extractUserId(initData);
      this.setCache(`user_${extractedUserId}`, data.user);
      console.debug('[CACHE] Пользователь сохранен в кэш после валидации');

      return { ok: true, user: data.user };
    } catch (error) {
      console.error('Error validating user:', error);
      return { ok: false, error: error.message };
    }
  }

  detectLoginType() {
    // Проверяем, является ли это Telegram WebApp
    const isWebApp = window.Telegram?.WebApp?.initData;
    
    if (isWebApp) {
      return 'webApp';
    }
    
    // Проверяем наличие признаков браузерного входа
    return 'browser';
  }
  
  async checkLoginType(userAgent = null) {
    try {
      const response = await fetch('/api/auth/check-type', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          initData: this.getInitData(),
          userAgent: userAgent || navigator.userAgent
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Login type check failed');
      }

      return data;
    } catch (error) {
      console.error('Error checking login type:', error);
      // По умолчанию возвращаем browser, если не удалось определить
      return { loginType: 'browser', isWebApp: false };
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
}

// Создаем экземпляр WebAppAuth
export const webAppAuth = new WebAppAuth();

// Хук для использования WebAppAuth
export const useWebAppAuth = () => {
  return webAppAuth;
};