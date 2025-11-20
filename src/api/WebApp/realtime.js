/**
 * Файл: realtime.js
 * Назначение: Содержит функции для работы с realtime-обновлениями для Telegram WebApp
 * Основные функции: subscribeToBookings, subscribeToCourts, subscribeToUsers, subscribeToLocations
 */

import { createClient } from '@supabase/supabase-js';

// Базовый класс для кэширования, который будет использоваться в функциях realtime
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

class WebAppRealtime extends BaseCache {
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

  // --- Методы для работы с realtime-обновлениями ---
  
  subscribeToBookings(callback) {
    return this.supabase
      .channel('bookings_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookings',
        },
        (payload) => {
          callback(payload);
          console.debug('[CACHE] Изменение в бронированиях, очищаем связанные кэши');
          // Очищаем кэш бронирований при изменениях
          this.clearCache('bookings_'); // Clear all bookings caches (using partial match)
          this.clearCache('my_bookings_'); // Clear all my bookings caches (using partial match)
        }
      )
      .subscribe();
  }

  subscribeToCourts(callback) {
    return this.supabase
      .channel('courts_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'courts',
        },
        (payload) => {
          callback(payload);
          console.debug('[CACHE] Изменение в кортах, очищаем кэш кортов');
          // Очищаем кэш кортов при изменениях
          this.clearCache('courts');
        }
      )
      .subscribe();
  }

  subscribeToUsers(callback) {
    return this.supabase
      .channel('users_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'users',
        },
        (payload) => {
          callback(payload);
          console.debug('[CACHE] Изменение в пользователях, очищаем связанные кэши');
          // Очищаем кэш пользователей при изменениях
          this.clearCache('user_'); // Clear all user caches (using partial match)
          this.clearCache('partners');
        }
      )
      .subscribe();
  }

  subscribeToLocations(callback) {
    return this.supabase
      .channel('locations_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'locations',
        },
        (payload) => {
          callback(payload);
          console.debug('[CACHE] Изменение в локациях, очищаем кэш локаций');
          // Очищаем кэш мест при изменениях
          this.clearCache('locations');
        }
      )
      .subscribe();
  }
}

// Создаем экземпляр WebAppRealtime
export const webAppRealtime = new WebAppRealtime();

// Хук для использования WebAppRealtime
export const useWebAppRealtime = () => {
  return webAppRealtime;
};