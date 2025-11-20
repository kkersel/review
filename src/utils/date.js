// Утилиты для работы с датами

const dateUtils = {
  // Форматировать дату в формат "13 ноября"
  formatDate(dateString) {
    const date = new Date(dateString);
    const options = { day: 'numeric', month: 'long' };
    return date.toLocaleDateString('ru-RU', options);
  },

  // Форматировать дату в формат "13 ноября 2023"
  formatDateFull(dateString) {
    const date = new Date(dateString);
    const options = { day: 'numeric', month: 'long', year: 'numeric' };
    return date.toLocaleDateString('ru-RU', options);
  },

  // Форматировать время в формат "14:30"
  formatTime(timeString) {
    if (!timeString) return '';
    // Если строка времени в формате "HH:MM:SS", возвращаем только "HH:MM"
    if (timeString.includes(':')) {
      const parts = timeString.split(':');
      if (parts.length >= 2) {
        return `${parts[0]}:${parts[1]}`;
      }
    }
    return timeString.substring(0, 5);
  },

  // Получить следующую дату
  getNextDate(dateString) {
    const date = new Date(dateString);
    date.setDate(date.getDate() + 1);
    // Форматируем дату в формате YYYY-MM-DD без учета часового пояса
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  // Получить предыдущую дату
  getPrevDate(dateString) {
    const date = new Date(dateString);
    date.setDate(date.getDate() - 1);
    // Форматируем дату в формате YYYY-MM-DD без учета часового пояса
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  // Проверить, является ли дата сегодняшней
  isToday(dateString) {
    const today = new Date();
    const date = new Date(dateString);
    return date.toDateString() === today.toDateString();
  },

  // Проверить, является ли дата вчерашней
  isYesterday(dateString) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const date = new Date(dateString);
    return date.toDateString() === yesterday.toDateString();
  },

  // Проверить, является ли дата завтрашней
  isTomorrow(dateString) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const date = new Date(dateString);
    return date.toDateString() === tomorrow.toDateString();
  },

  // Получить массив дат на 7 дней начиная с указанной даты
  getWeekDates(startDate = new Date()) {
    const dates = [];
    const currentDate = new Date(startDate);
    
    for (let i = 0; i < 7; i++) {
      dates.push(new Date(currentDate));
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return dates;
  },

  // Получить название дня недели
  getDayName(dateString) {
    const date = new Date(dateString);
    const options = { weekday: 'long' };
    return date.toLocaleDateString('ru-RU', options);
  },

  // Форматировать дату в формат "понедельник, 13 ноября"
  formatDateWithWeekday(dateString) {
    const date = new Date(dateString);
    const options = { weekday: 'long', day: 'numeric', month: 'long' };
    return date.toLocaleDateString('ru-RU', options);
  }
};

export default dateUtils;