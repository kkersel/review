/**
 * Файл: client.js
 * Назначение: Объединенный API клиент, содержащий функции из WebApp и Widget
 * Основные функции: объединяет аутентификацию, управление пользователями, бронированиями, администрирование и т.д.
 */

import { webAppAuth } from './WebApp/auth';
import { webAppUserManagement } from './WebApp/userManagement';
import { webAppBooking } from './WebApp/booking';
import { webAppRealtime } from './WebApp/realtime';
import { webAppAdmin } from './WebApp/admin';
import { widgetAuth } from './Widget/auth';
import { widgetData } from './Widget/data';

// Класс, объединяющий все функции API
class ApiClient {
  constructor() {
    // Используем WebApp аутентификацию как основную (она более полная)
    this.auth = webAppAuth;
    this.userManagement = webAppUserManagement;
    this.booking = webAppBooking;
    this.realtime = webAppRealtime;
    this.admin = webAppAdmin;
    this.widgetAuth = widgetAuth;
    this.data = widgetData;
  }

   // Доступ к Supabase клиенту
   get supabase() {
     // Возвращаем экземпляр Supabase клиента через WebAppAuth
     if (!this._supabase) {
       this._supabase = this.auth.supabase;
     }
     return this._supabase;
   }

  // Методы для кэширования (берем из любого экземпляра, т.к. все они имеют одинаковую реализацию)
  setCache(key, data, isStatic = false) {
    return this.auth.setCache(key, data, isStatic);
  }

 getCache(key) {
    return this.auth.getCache(key);
  }

  clearCache(pattern) {
    return this.auth.clearCache(pattern);
  }

 // Вспомогательные методы
  getInitData(initData) {
    return this.auth.getInitData(initData);
  }

 extractUserId(initData) {
    // Используем универсальный метод из WebApp, который может обрабатывать оба формата
    return this.auth.extractUserId(initData);
  }

  isAdmin(userId) {
    return this.auth.isAdmin(userId);
 }

  // Методы для работы с пользователями
 async getUser(initData) {
    return await this.userManagement.getUser(initData);
  }

  async updateUser(userId, updateData, initData) {
    return await this.userManagement.updateUser(userId, updateData, initData);
  }

  async getUsersForPartners() {
    return await this.userManagement.getUsersForPartners();
  }

  async updateUserNtrpLevel(userId, ntrpLevel, initData) {
    return await this.userManagement.updateUserNtrpLevel(userId, ntrpLevel, initData);
  }

 // Методы для работы с местами
  async getLocations() {
    return await this.data.getLocations();
  }

  async createLocation(locationData, initData) {
    return await this.admin.createLocation(locationData, initData);
  }

  async updateLocation(locationId, updateData, initData) {
    return await this.admin.updateLocation(locationId, updateData, initData);
  }

  async deleteLocation(locationId, initData) {
    return await this.admin.deleteLocation(locationId, initData);
  }

  async updateLocationStatus(locationId, isActive, initData) {
    return await this.admin.updateLocationStatus(locationId, isActive, initData);
  }

  // Методы для работы с кортами
  async getCourts() {
    return await this.data.getCourts();
  }

 async getCourt(courtId) {
    return await this.data.getCourt(courtId);
  }

 async createCourt(courtData, initData) {
    return await this.admin.createCourt(courtData, initData);
  }

  async updateCourt(courtId, updateData, initData) {
    return await this.admin.updateCourt(courtId, updateData, initData);
  }

  async deleteCourt(courtId, initData) {
    return await this.admin.deleteCourt(courtId, initData);
  }

  async updateCourtStatus(courtId, isActive, initData) {
    return await this.admin.updateCourtStatus(courtId, isActive, initData);
  }

  // Методы для работы с бронированиями
  async getBookings(date = null, courtId = null) {
    return await this.booking.getBookings(date, courtId);
  }

 async getMyBookings(userId) {
    return await this.booking.getMyBookings(userId);
  }

  async bookCourt(date, startTime, courtId, userId, initData) {
    return await this.booking.bookCourt(date, startTime, courtId, userId, initData);
  }

  async cancelBooking(bookingId, userId, initData) {
    return await this.booking.cancelBooking(bookingId, userId, initData);
  }

  async validateBooking(userId, date, courtId) {
    return await this.booking.validateBooking(userId, date, courtId);
  }

 // Методы для аутентификации
  async validateUser(initData, loginType = null) {
    // Если тип входа не указан, определяем его
    if (!loginType) {
      // Для WebApp используем detectLoginType, для Widget - предполагаем 'widget'
      loginType = this.detectLoginType();
    }
    
    if (loginType === 'webApp') {
      return await this.auth.validateUser(initData, loginType);
    } else {
      return await this.widgetAuth.validateUser(initData, loginType);
    }
  }

  detectLoginType() {
    return this.auth.detectLoginType();
  }

  async checkLoginType(userAgent = null) {
    return await this.auth.checkLoginType(userAgent);
  }

 // Методы для работы с realtime-обновлениями
  subscribeToBookings(callback) {
    return this.realtime.subscribeToBookings(callback);
 }

  subscribeToCourts(callback) {
    return this.realtime.subscribeToCourts(callback);
  }

  subscribeToUsers(callback) {
    return this.realtime.subscribeToUsers(callback);
  }

 subscribeToLocations(callback) {
    return this.realtime.subscribeToLocations(callback);
 }
}

// Создаем экземпляр API клиента
export const apiClient = new ApiClient();

// Хук для использования API клиента
export const useApiClient = () => {
  return apiClient;
};