import { apiClient } from '../api/client';

const realtimeService = {
  // Подписаться на обновления бронирований
  subscribeToBookings(callback) {
    return apiClient.subscribeToBookings(callback);
  },

  // Подписаться на обновления кортов
  subscribeToCourts(callback) {
    return apiClient.subscribeToCourts(callback);
  },

  // Подписаться на обновления пользователей
  subscribeToUsers(callback) {
    return apiClient.subscribeToUsers(callback);
  },

  // Подписаться на обновления мест
  subscribeToLocations(callback) {
    return apiClient.subscribeToLocations(callback);
  },

  // Отписаться от всех обновлений
  unsubscribeAll(subscriptions) {
    if (Array.isArray(subscriptions)) {
      subscriptions.forEach(sub => {
        if (sub && typeof sub.unsubscribe === 'function') {
          sub.unsubscribe();
        }
      });
    }
  }
};

export default realtimeService;