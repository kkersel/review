/**
 * Файл: booking.js
 * Назначение: Содержит функции бронирования для Telegram WebApp
 * Основные функции: getBookings, getMyBookings, bookCourt, cancelBooking, validateBooking
 */

import { createClient } from '@supabase/supabase-js';

// Базовый класс для кэширования, который будет использоваться в функциях бронирования
class BaseCache {
  constructor() {
    this.cache = new Map();
    this.cacheTimeouts = new Map();
    this.cacheTimeout = 5 * 60 * 100; // 5 минут для динамических данных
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

class WebAppBooking extends BaseCache {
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

  // Helper method to get the start of the current week based on the reset time (Sunday 23:59:58)
  getWeekStart() {
    const now = new Date();
    // Get the most recent Sunday at 23:59:58
    const currentSunday = new Date(now);
    const daysSinceSunday = currentSunday.getDay(); // 0 is Sunday
    currentSunday.setDate(currentSunday.getDate() - daysSinceSunday); // Go back to this Sunday
    currentSunday.setHours(23, 59, 58, 0); // Set to 23:59:58

    // If the current time is after Sunday 23:59:58, then this is the start of the current week
    // Otherwise, we're still in the previous week, so go back 7 days
    if (now > currentSunday) {
      // We're past Sunday 23:59:58, so use this Sunday 23:59:58 as the week start
      return currentSunday;
    } else {
      // We're before Sunday 23:59:58, so the week started last Sunday 23:59:58
      const previousSunday = new Date(currentSunday);
      previousSunday.setDate(previousSunday.getDate() - 7);
      return previousSunday;
    }
 }
  
  // --- Методы для работы с бронированиями ---
  
  async getBookings(date = null, courtId = null) {
    const cacheKey = `bookings_${date || 'all'}_${courtId || 'all'}`;
    const cached = this.getCache(cacheKey);
    
    if (cached) {
      console.debug(`[CACHE] Возвращаем бронирования из кэша для ключа ${cacheKey}`);
      return { ok: true, bookings: cached };
    }

    console.debug(`[CACHE] Запрашиваем бронирования из API для ключа ${cacheKey}`);
    try {
      let query = this.supabase
        .from('bookings')
        .select(`
          *,
          user:users(username, first_name, last_name, avatar_url, ntrp_level),
          court:courts(name, location_id)
        `)
        .eq('status', 'active');

      if (date) {
        query = query.eq('date', date);
      }

      if (courtId) {
        query = query.eq('court_id', courtId);
      }

      query = query.order('date').order('start_time');

      const response = await query;

      if (response.error) {
        throw new Error(response.error.message);
      }

      // Добавляем информацию о местоположении корта
      const bookingsWithLocation = await Promise.all(response.data.map(async (booking) => {
        if (booking.court?.location_id) {
          const locationResponse = await this.supabase
            .from('locations')
            .select('name, address')
            .eq('id', booking.court.location_id)
            .single();
            
          if (!locationResponse.error && locationResponse.data) {
            booking.court.location = locationResponse.data;
          }
        }
        return booking;
      }));

      this.setCache(cacheKey, bookingsWithLocation);
      console.debug(`[CACHE] Бронирования сохранены в кэш с ключом ${cacheKey}`);
      return { ok: true, bookings: bookingsWithLocation };
    } catch (error) {
      console.error('Error fetching bookings:', error);
      return { ok: false, error: error.message };
    }
  }

 async getMyBookings(userId) {
    const cacheKey = `my_bookings_${userId}`;
    const cached = this.getCache(cacheKey);
    
    if (cached) {
      console.debug(`[CACHE] Возвращаем мои бронирования из кэша для пользователя ${userId}`);
      return { ok: true, bookings: cached };
    }

    console.debug(`[CACHE] Запрашиваем мои бронирования из API для пользователя ${userId}`);
    try {
      const response = await this.supabase
        .from('bookings')
        .select(`
          *,
          court:courts(name, location_id)
        `)
        .eq('user_id', userId)
        .eq('status', 'active')
        .order('date')
        .order('start_time');

      if (response.error) {
        // --- MODIFICATION START ---
        console.error('Supabase getMyBookings error:', response.error);
        // --- MODIFICATION END ---
        throw new Error(response.error.message);
      }

      // Добавляем информацию о местоположении корта
      const bookingsWithLocation = await Promise.all(response.data.map(async (booking) => {
        if (booking.court?.location_id) {
          const locationResponse = await this.supabase
            .from('locations')
            .select('name, address')
            .eq('id', booking.court.location_id)
            .single();
            
          if (!locationResponse.error && locationResponse.data) {
            booking.court.location = locationResponse.data;
          }
        }
        return booking;
      }));

      this.setCache(cacheKey, bookingsWithLocation);
      console.debug(`[CACHE] Мои бронирования сохранены в кэш для пользователя ${userId}`);
      return { ok: true, bookings: bookingsWithLocation };
    } catch (error) {
      console.error('Error fetching user bookings:', error);
      return { ok: false, error: error.message };
    }
  }

 async bookCourt(date, startTime, courtId, userId, initData) {
    try {
      const actualInitData = this.getInitData(initData);
      if (!actualInitData) {
        return { ok: false, error: 'No initData available' };
      }

      // If userId is not provided, extract it from initData
      const extractedUserId = userId || this.extractUserId(actualInitData);
      
      // Рассчитываем end_time (бронирование на 1 час)
      const [startHour, startMinute] = startTime.split(':').map(Number);
      const endHour = startHour + 1;
      const endTime = `${endHour.toString().padStart(2, '0')}:${startMinute.toString().padStart(2, '0')}`;
      
      // Проверяем ограничения на бронирование
      const validation = await this.validateBooking(extractedUserId, date, courtId, startTime, endTime);
      if (!validation.ok) {
        return validation;
      }

      const response = await this.supabase
        .from('bookings')
        .insert([{
          user_id: extractedUserId,
          court_id: courtId,
          date: date,
          start_time: startTime,
          end_time: endTime,
          status: 'active'
        }])
        .select(`
          *,
          court:courts(name)
        `)
        .single();

      if (response.error) {
        // --- MODIFICATION START ---
        console.error('Supabase bookCourt error:', response.error);
        // --- MODIFICATION END ---
        throw new Error(response.error.message);
      }

      console.debug(`[CACHE] Бронирование создано, очищаем связанные кэши для бронирования корта ${courtId} на дату ${date}`);
      // Очищаем кэш, связанный с бронированиями
      this.clearCache('bookings_'); // Clear all bookings caches (using partial match)
      this.clearCache(`my_bookings_${extractedUserId}`); // Clear specific user's bookings cache
      this.clearCache(`available_times_${courtId}_${date}`);

      return { ok: true, booking: response.data };
    } catch (error) {
      console.error('Error booking court:', error);
      return { ok: false, error: error.message };
    }
  }

 async cancelBooking(bookingId, userId, initData) {
    try {
      const actualInitData = this.getInitData(initData);
      if (!actualInitData) {
        return { ok: false, error: 'No initData available' };
      }

      // If userId is not provided, extract it from initData
      const extractedUserId = userId || this.extractUserId(actualInitData);
      
      // Проверяем, что бронирование принадлежит пользователю
      const bookingResponse = await this.supabase
        .from('bookings')
        .select('user_id')
        .eq('id', bookingId)
        .single();

      if (bookingResponse.error) {
        throw new Error(bookingResponse.error.message);
      }

      const bookingUserIdStr = String(bookingResponse.data.user_id);
      const extractedUserIdStr = String(extractedUserId);
      if (bookingUserIdStr !== extractedUserIdStr) {
        // Проверяем, является ли пользователь администратором
        if (!(await this.isAdmin(extractedUserIdStr))) {
          return { ok: false, error: 'Unauthorized' };
        }
      }

      const response = await this.supabase
        .from('bookings')
        .update({ status: 'cancelled', updated_at: new Date().toISOString() })
        .eq('id', bookingId)
        .select(`
          *,
          court:courts(name)
        `)
        .single();

      if (response.error) {
        // --- MODIFICATION START ---
        console.error('Supabase cancelBooking error:', response.error);
        // --- MODIFICATION END ---
        throw new Error(response.error.message);
      }

      console.debug(`[CACHE] Бронирование ${bookingId} отменено, очищаем связанные кэши`);
      // Очищаем кэш, связанный с бронированиями
      this.clearCache('bookings_'); // Clear all bookings caches (using partial match)
      this.clearCache(`my_bookings_${extractedUserId}`); // Clear specific user's bookings cache
      this.clearCache(`available_times_`); // Clear all available times caches (using partial match)

      return { ok: true, booking: response.data };
    } catch (error) {
      console.error('Error canceling booking:', error);
      return { ok: false, error: error.message };
    }
  }
  
  // --- Вспомогательные методы ---
  
  // Helper function to check if two time ranges overlap
  doTimeRangesOverlap(start1, end1, start2, end2) {
    // Convert time strings to comparable format (minutes from 00:00)
    const [start1Hour, start1Min] = start1.split(':').map(Number);
    const [end1Hour, end1Min] = end1.split(':').map(Number);
    const [start2Hour, start2Min] = start2.split(':').map(Number);
    const [end2Hour, end2Min] = end2.split(':').map(Number);
    
    const start1Total = start1Hour * 60 + start1Min;
    const end1Total = end1Hour * 60 + end1Min;
    const start2Total = start2Hour * 60 + start2Min;
    const end2Total = end2Hour * 60 + end2Min;
    
    return start1Total < end2Total && start2Total < end1Total;
  }
  
  async validateBooking(userId, date, courtId, startTime, endTime) {
    // Проверяем, что пользователь не превышает лимит бронирований для конкретного корта (7 в неделю)
    // Неделя с воскресенья по воскресенье
    const weekStart = this.getWeekStart(); // Get the start of the current week (Sunday at 00:00)
    const weekStartStr = weekStart.toISOString().split('T')[0];

    const weeklyBookingsResponse = await this.supabase
      .from('bookings')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .eq('court_id', courtId)
      .eq('status', 'active')
      .gte('date', weekStartStr);

    if (weeklyBookingsResponse.error) {
      return { ok: false, error: 'Error checking booking limits' };
    }

    if (weeklyBookingsResponse.count >= 7) {
      return { ok: false, error: 'You have reached the weekly booking limit for this court (7 bookings per week)' };
    }

    // Проверяем, что пользователь не бронировал этот корт сегодня
    const todayBookingsResponse = await this.supabase
      .from('bookings')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .eq('court_id', courtId)
      .eq('date', date)
      .eq('status', 'active');

    if (todayBookingsResponse.error) {
      return { ok: false, error: 'Error checking today\'s bookings' };
    }

    if (todayBookingsResponse.count > 0) {
      return { ok: false, error: 'You already have a booking for this court on this date' };
    }
    
    // Проверяем, не бронирует ли пользователь другой корт на то же время
    const timeConflictResponse = await this.supabase
      .from('bookings')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .eq('date', date)
      .eq('status', 'active')
      .neq('court_id', courtId); // на другом корте

    if (timeConflictResponse.error) {
      return { ok: false, error: 'Error checking time conflicts' };
    }

    // Проверяем пересечение времени для каждого бронирования
    if (timeConflictResponse.data && timeConflictResponse.data.length > 0) {
      for (const booking of timeConflictResponse.data) {
        if (this.doTimeRangesOverlap(startTime, endTime, booking.start_time, booking.end_time)) {
          return { ok: false, error: 'You already have an active booking at this time on a different court' };
        }
      }
    }

    return { ok: true };
  }
}

// Создаем экземпляр WebAppBooking
export const webAppBooking = new WebAppBooking();

// Хук для использования WebAppBooking
export const useWebAppBooking = () => {
  return webAppBooking;
};