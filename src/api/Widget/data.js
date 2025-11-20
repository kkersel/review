/**
 * Файл: data.js
 * Назначение: Содержит общие функции для работы с данными (получение мест, кортов и т.д.) для браузерного виджета
 * Основные функции: getLocations, getCourts, getCourt
 */

import { createClient } from '@supabase/supabase-js';

// Базовый класс для кэширования, который будет использоваться в функциях работы с данными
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

class WidgetData extends BaseCache {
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

  // --- Методы для работы с местами ---
  
  async getLocations() {
    const cacheKey = 'locations';
    const cached = this.getCache(cacheKey);
    
    if (cached) {
      console.debug('[CACHE] Возвращаем локации из кэша');
      return { ok: true, locations: cached };
    }

    console.debug('[CACHE] Запрашиваем локации из API');
    try {
      // Запрос ко всем локациям без фильтра по is_active, так как это поле отсутствует в таблице locations
      const response = await this.supabase
        .from('locations')
        .select('*')
        .order('name');

      if (response.error) {
        throw new Error(response.error.message);
      }

      this.setCache(cacheKey, response.data, true); // Статические данные
      console.debug('[CACHE] Локации сохранены в кэш');
      return { ok: true, locations: response.data };
    } catch (error) {
      console.error('Error fetching locations:', error);
      return { ok: false, error: error.message };
    }
  }

 // --- Методы для работы с кортами ---
  
  async getCourts() {
    const cacheKey = 'courts';
    const cached = this.getCache(cacheKey);
    
    if (cached) {
      console.debug('[CACHE] Возвращаем корты из кэша');
      return { ok: true, courts: cached };
    }

    console.debug('[CACHE] Запрашиваем корты из API');
    try {
      const response = await this.supabase
        .from('courts')
        .select(`
          *,
          location:locations(name, address)
        `)
        .eq('is_active', true)
        .order('name');

      if (response.error) {
        throw new Error(response.error.message);
      }

      this.setCache(cacheKey, response.data, true); // Статические данные
      console.debug('[CACHE] Корты сохранены в кэш');
      return { ok: true, courts: response.data };
    } catch (error) {
      console.error('Error fetching courts:', error);
      return { ok: false, error: error.message };
    }
  }

 async getCourt(courtId) {
    const cacheKey = `court_${courtId}`;
    const cached = this.getCache(cacheKey);
    
    if (cached) {
      console.debug(`[CACHE] Возвращаем корт ${courtId} из кэша`);
      return { ok: true, court: cached };
    }

    console.debug(`[CACHE] Запрашиваем корт ${courtId} из API`);
    try {
      const response = await this.supabase
        .from('courts')
        .select(`
          *,
          location:locations(name, address)
        `)
        .eq('id', courtId)
        .single();

      if (response.error) {
        throw new Error(response.error.message);
      }

      this.setCache(cacheKey, response.data, true); // Статические данные
      console.debug(`[CACHE] Корт ${courtId} сохранен в кэш`);
      return { ok: true, court: response.data };
    } catch (error) {
      console.error('Error fetching court:', error);
      return { ok: false, error: error.message };
    }
  }
}

// Создаем экземпляр WidgetData
export const widgetData = new WidgetData();

// Хук для использования WidgetData
export const useWidgetData = () => {
  return widgetData;
};