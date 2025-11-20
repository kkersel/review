/**
 * Файл: index.js
 * Назначение: Главный файл экспорта для API модуля
 * Основные функции: Реэкспорт всех API клиентов и сервисов
 */

// Основной API клиент
export { apiClient, useApiClient } from './client';

// WebApp API компоненты
export { webAppAuth, useWebAppAuth } from './WebApp/auth';
export { webAppUserManagement, useWebAppUserManagement } from './WebApp/userManagement';
export { webAppBooking, useWebAppBooking } from './WebApp/booking';
export { webAppRealtime, useWebAppRealtime } from './WebApp/realtime';
export { webAppAdmin, useWebAppAdmin } from './WebApp/admin';

// Widget API компоненты
export { widgetAuth, useWidgetAuth } from './Widget/auth';
export { widgetData, useWidgetData } from './Widget/data';