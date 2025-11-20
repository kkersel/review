import { apiClient } from '../api/client';

// Helper function to check if two time ranges overlap
function doTimeRangesOverlap(start1, end1, start2, end2) {
  return start1 < end2 && start2 < end1;
}

// Helper function to get the start of the current week based on the reset time (Sunday 23:59:58)
function getWeekStart() {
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

const bookingService = {
  // Получить доступное время для бронирования
 async getAvailableTimes(courtId, date) {
    const cacheKey = `available_times_${courtId}_${date}`;
    const cached = apiClient.getCache(cacheKey);
    
    if (cached) {
      console.debug(`[CACHE] Возвращаем доступное время из кэша для корта ${courtId} на дату ${date}`);
      return { ok: true, times: cached };
    }

    console.debug(`[CACHE] Запрашиваем доступное время из API для корта ${courtId} на дату ${date}`);
    try {
      // Получаем все бронирования для этого корта на эту дату
      const bookingsResponse = await apiClient.getBookings(date, courtId);
      if (!bookingsResponse.ok) {
        console.error('Error getting bookings for available times:', bookingsResponse.error);
        return bookingsResponse;
      }

      // Также получаем бронирования других кортов на ту же дату и время, чтобы исключить конфликты
      const allDateBookingsResponse = await apiClient.getBookings(date, null);
      if (!allDateBookingsResponse.ok) {
        console.error('Error getting all date bookings for available times:', allDateBookingsResponse.error);
        return allDateBookingsResponse;
      }

      // Генерируем все возможные временные слоты (с 7:00 до 22:00, так как бронирование на 1 час и последний слот в 22:00 закончится в 23:00)
      const allSlots = [];
      for (let hour = 7; hour < 23; hour++) {
        allSlots.push(`${hour.toString().padStart(2, '0')}:00`);
      }

      // Получаем забронированные слоты для конкретного корта
      const courtBookedSlots = bookingsResponse.bookings?.map(booking => booking.start_time) || [];

      // Получаем слоты, занятые другими кортами (для предотвращения бронирования на одно и то же время разных кортов)
      const timeConflictSlots = allDateBookingsResponse.bookings?.filter(booking =>
        booking.court_id != courtId &&
        booking.date === date &&
        booking.status === 'active'
      ).map(booking => booking.start_time) || [];

      // Объединяем занятые слоты
      const allBookedSlots = [...new Set([...courtBookedSlots, ...timeConflictSlots])];

      // Фильтруем доступные слоты
      const availableSlots = allSlots.filter(slot => !allBookedSlots.includes(slot));

      apiClient.setCache(cacheKey, availableSlots);
      console.debug(`[CACHE] Доступное время сохранено в кэш для корта ${courtId} на дату ${date}`);
      return { ok: true, times: availableSlots };
    } catch (error) {
      console.error('Error getting available times:', error);
      return { ok: false, error: error.message };
    }
  },

  // Проверить, есть ли у пользователя бронь на определенную дату и корт
  async hasBooking(userId, courtId, date) {
    const cacheKey = `user_booking_${userId}_${courtId}_${date}`;
    const cached = apiClient.getCache(cacheKey);
    
    if (cached !== undefined) {
      console.debug(`[CACHE] Возвращаем проверку бронирования из кэша для пользователя ${userId}, корта ${courtId}, даты ${date}`);
      return { ok: true, hasBooking: cached };
    }

    try {
      // Получаем все бронирования пользователя
      const response = await apiClient.getMyBookings(userId);
      if (!response.ok) {
        console.error('Error checking user booking:', response.error);
        const result = { ok: false, error: response.error };
        apiClient.setCache(cacheKey, result);
        return result;
      }

      // Проверяем, есть ли бронирование у указанного пользователя на этот конкретный корт в этот день
      const hasBooking = response.bookings && Array.isArray(response.bookings)
        ? response.bookings.some(booking =>
            booking.court_id == courtId &&
            booking.date === date &&
            booking.status === 'active'
          )
        : false;

      apiClient.setCache(cacheKey, hasBooking);
      return { ok: true, hasBooking };
    } catch (error) {
      console.error('Error checking user booking:', error);
      const result = { ok: false, error: error.message };
      apiClient.setCache(cacheKey, result);
      return result;
    }
  },

  // Проверить лимиты бронирования
  async checkBookingLimits(userId, date, courtId) {
    const cacheKey = `booking_limits_${userId}_${date}_${courtId}`;
    const cached = apiClient.getCache(cacheKey);
    
    if (cached !== undefined) {
      console.debug(`[CACHE] Возвращаем проверку лимитов бронирования из кэша для пользователя ${userId}, даты ${date}, корта ${courtId}`);
      return cached;
    }

    try {
      // Проверяем недельный лимит для конкретного корта (7 бронирований в неделю на один корт)
      // Неделя с воскресенья по воскресенье
      const weekStart = getWeekStart(); // Get the start of the current week (Sunday at 00:00:00)
      const weekStartStr = weekStart.toISOString().split('T')[0];

      // Получаем все бронирования пользователя для этого корта за текущую неделю
      const allBookingsResponse = await apiClient.getMyBookings(userId);
      if (!allBookingsResponse.ok) {
        const result = { ok: false, error: 'Error checking booking limits' };
        apiClient.setCache(cacheKey, result);
        return result;
      }

      const allBookings = allBookingsResponse.bookings || [];
      const courtWeeklyBookings = allBookings.filter(booking => {
        const bookingDate = new Date(booking.date);
        return booking.court_id == courtId &&
               booking.status === 'active' &&
               bookingDate >= weekStart &&
               bookingDate <= new Date(); // Only consider bookings from current week until now
      });

      if (courtWeeklyBookings.length >= 7) {
        const result = { ok: false, error: 'You have reached the weekly booking limit for this court (7 bookings per week)' };
        apiClient.setCache(cacheKey, result);
        return result;
      }

      // Проверяем дневной лимит (1 бронирование в день на один корт)
      const dailyBookings = allBookings.filter(booking => {
        return booking.date === date &&
               booking.court_id == courtId &&
               booking.status === 'active';
      });

      if (dailyBookings.length > 0) {
        const result = { ok: false, error: 'You already have a booking for this court on this date' };
        apiClient.setCache(cacheKey, result);
        return result;
      }

      const result = { ok: true };
      apiClient.setCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error('Error checking booking limits:', error);
      const result = { ok: false, error: error.message };
      apiClient.setCache(cacheKey, result);
      return result;
    }
  }
};

export default bookingService;
export { bookingService };