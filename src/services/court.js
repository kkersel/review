import { apiClient } from '../api/client';

const courtService = {
  // Получить корт с бронированиями на определенную дату
  async getCourtWithBookings(courtId, date) {
    try {
      // Получаем информацию о корте
      const courtResponse = await apiClient.getCourt(courtId);
      if (!courtResponse.ok) {
        return courtResponse;
      }

      // Получаем бронирования для этого корта на указанную дату
      const bookingsResponse = await apiClient.getBookings(date, courtId);
      if (!bookingsResponse.ok) {
        return bookingsResponse;
      }

      return {
        ok: true,
        court: courtResponse.court,
        bookings: bookingsResponse.bookings
      };
    } catch (error) {
      console.error('Error getting court with bookings:', error);
      return { ok: false, error: error.message };
    }
  },

  // Проверить доступность корта на определенную дату и время
  async checkAvailability(courtId, date, time) {
    try {
      const bookingsResponse = await apiClient.getBookings(date, courtId);
      if (!bookingsResponse.ok) {
        return bookingsResponse;
      }

      const isAvailable = !bookingsResponse.bookings.some(booking => 
        booking.start_time === time && booking.status === 'active'
      );

      return { ok: true, isAvailable };
    } catch (error) {
      console.error('Error checking availability:', error);
      return { ok: false, error: error.message };
    }
  }
};

export default courtService;