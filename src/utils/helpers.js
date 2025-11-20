/**
 * Утилиты для всего приложения
 */

// Форматирование даты в формат "13 ноября"
export const formatDate = (dateString) => {
  const date = new Date(dateString);
  const options = { day: 'numeric', month: 'long' };
  return date.toLocaleDateString('ru-RU', options);
};

// Форматирование даты в формат "13 ноября 2023"
export const formatDateFull = (dateString) => {
  const date = new Date(dateString);
  const options = { day: 'numeric', month: 'long', year: 'numeric' };
  return date.toLocaleDateString('ru-RU', options);
};

// Форматирование времени в формат "14:30"
export const formatTime = (timeString) => {
  if (!timeString) return '';
  return timeString.substring(0, 5);
};

// Проверка, является ли дата сегодняшней
export const isToday = (dateString) => {
  const today = new Date();
  const date = new Date(dateString);
  return date.toDateString() === today.toDateString();
};

// Проверка, является ли дата вчерашней
export const isYesterday = (dateString) => {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const date = new Date(dateString);
  return date.toDateString() === yesterday.toDateString();
};

// Проверка, является ли дата завтрашней
export const isTomorrow = (dateString) => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const date = new Date(dateString);
  return date.toDateString() === tomorrow.toDateString();
};

// Получение названия дня недели
export const getDayName = (dateString) => {
  const date = new Date(dateString);
  const options = { weekday: 'long' };
  return date.toLocaleDateString('ru-RU', options);
};

// Обрезка строки до определенной длины и добавление ...
export const truncateString = (str, maxLength) => {
  if (!str || str.length <= maxLength) return str;
  return str.slice(0, maxLength) + '...';
};

// Форматирование имени пользователя
export const formatUserName = (firstName, lastName) => {
  if (!firstName) return '';
  
  if (lastName) {
    return `${firstName} ${lastName}`;
  }
  
  return firstName;
};

// Получение первых букв имени и фамилии
export const getInitials = (name) => {
  if (!name) return '?';
  
  const words = name.trim().split(/\s+/);
  if (words.length === 0) return '?';
  
  if (words.length === 1) {
    return words[0][0].toUpperCase();
  }
  
  return (words[0][0] + words[1][0]).toUpperCase();
};

// Проверка, равны ли два объекта
export const deepEqual = (obj1, obj2) => {
  if (obj1 === obj2) return true;
  
  if (obj1 == null || obj2 == null) return obj1 === obj2;
  
  if (typeof obj1 !== 'object' || typeof obj2 !== 'object') {
    return obj1 === obj2;
  }
  
  const keys1 = Object.keys(obj1);
  const keys2 = Object.keys(obj2);
  
  if (keys1.length !== keys2.length) return false;
  
  for (let key of keys1) {
    if (!keys2.includes(key)) return false;
    if (!deepEqual(obj1[key], obj2[key])) return false;
  }
  
  return true;
};

// Копирование текста в буфер обмена
export const copyToClipboard = async (text) => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return { ok: true };
    } else {
      // Резервный метод для старых браузеров или небезопасных контекстов
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      
      const result = document.execCommand('copy');
      document.body.removeChild(textArea);
      
      return { ok: result };
    }
  } catch (error) {
    console.error('Error copying to clipboard:', error);
    return { ok: false, error: error.message };
  }
};

// Генерация уникального ID
export const generateId = () => {
  return Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
};

// Задержка выполнения
export const sleep = (ms) => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

// Обертка вызова функции с обработкой ошибок
export const safeCall = async (fn, ...args) => {
  try {
    const result = await fn(...args);
    return { ok: true, result };
  } catch (error) {
    return { ok: false, error: error.message };
  }
};

// Форматирование уровня NTRP (1.0 -> "1.0", 1 -> "1.0")
export const formatNtrpLevel = (level) => {
  if (level === null || level === undefined) return 'Не указан';
  if (typeof level === 'number') {
    return Number.isInteger(level) ? `${level}.0` : level.toFixed(1);
  }
  return level;
};

// Проверка, является ли пользователь администратором
export const isAdmin = (user) => {
  return user?.username === 'INNV1' || user?.is_admin || user?.id === 'INNV1';
};

// Централизованная обработка ошибок
export const handleApiError = (error, defaultMessage = 'Произошла ошибка при выполнении запроса') => {
  console.error('API Error:', error);
  
  let message = defaultMessage;
  
  if (error.message) {
    message = error.message;
  } else if (typeof error === 'string') {
    message = error;
  }
  
  // Возвращаем сообщение об ошибке для отображения пользователю
  return message;
};