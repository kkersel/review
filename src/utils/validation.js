/**
 * Функции валидации для всего приложения
 */

// Валидация описания пользователя
export const validateDescription = (description) => {
  if (!description) return true; // Пустое описание допустимо
  
  if (typeof description !== 'string') {
    return { isValid: false, error: 'Описание должно быть текстом' };
  }
  
  if (description.length > 500) {
    return { isValid: false, error: 'Описание слишком длинное (максимум 500 символов)' };
  }
  
  return { isValid: true };
};

// Валидация уровня NTRP
export const validateNtrpLevel = (level) => {
  if (level === null || level === undefined) return { isValid: true }; // Неуказанный уровень допустим
  
  if (typeof level !== 'number') {
    return { isValid: false, error: 'Уровень должен быть числом' };
  }
  
  // Проверяем, что уровень в допустимом диапазоне (от 1.0 до 7.0)
  if (level < 1.0 || level > 7.0) {
    return { isValid: false, error: 'Уровень должен быть от 1.0 до 7.0' };
  }
  
  // Проверяем, что значение имеет правильный шаг (0.5)
  const multiplied = level * 2;
  if (!Number.isInteger(multiplied)) {
    return { isValid: false, error: 'Уровень должен быть кратен 0.5 (например: 3, 3.5, 4)' };
  }
  
  return { isValid: true };
};

// Валидация времени
export const validateTime = (timeString) => {
  if (!timeString) return { isValid: false, error: 'Время обязательно' };
  
  // Проверяем формат HH:MM
  const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
  if (!timeRegex.test(timeString)) {
    return { isValid: false, error: 'Неверный формат времени (должно быть HH:MM)' };
  }
  
  return { isValid: true };
};

// Валидация даты
export const validateDate = (dateString) => {
  if (!dateString) return { isValid: false, error: 'Дата обязательна' };
  
  // Проверяем формат YYYY-MM-DD
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(dateString)) {
    return { isValid: false, error: 'Неверный формат даты (должно быть YYYY-MM-DD)' };
  }
  
  // Проверяем, что это действительная дата
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    return { isValid: false, error: 'Неверная дата' };
  }
  
  // Проверяем, что дата не в прошлом (кроме сегодняшнего дня)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const inputDate = new Date(dateString);
  inputDate.setHours(0, 0, 0, 0);
  
  if (inputDate < today) {
    return { isValid: false, error: 'Дата не может быть в прошлом' };
  }
  
  return { isValid: true };
};

// Валидация имени пользователя
export const validateUsername = (username) => {
  if (!username) return { isValid: true }; // Неуказанный юзернейм допустим
  
  if (typeof username !== 'string') {
    return { isValid: false, error: 'Имя пользователя должно быть текстом' };
  }
  
  if (username.length < 3 || username.length > 32) {
    return { isValid: false, error: 'Имя пользователя должно быть от 3 до 32 символов' };
  }
  
  // Проверяем, что имя пользователя содержит только допустимые символы
  const usernameRegex = /^[a-zA-Z0-9_]+$/;
  if (!usernameRegex.test(username)) {
    return { isValid: false, error: 'Имя пользователя может содержать только латинские буквы, цифры и подчеркивание' };
  }
  
  return { isValid: true };
};

// Валидация имени
export const validateName = (name) => {
  if (!name) return { isValid: false, error: 'Имя обязательно' };
  
  if (typeof name !== 'string') {
    return { isValid: false, error: 'Имя должно быть текстом' };
  }
  
  if (name.length < 1 || name.length > 50) {
    return { isValid: false, error: 'Имя должно быть от 1 до 50 символов' };
  }
  
  // Проверяем, что имя содержит только допустимые символы (буквы, пробелы, дефисы, апострофы)
  const nameRegex = /^[a-zA-Zа-яА-ЯёЁ\s\-']+$/;
  if (!nameRegex.test(name)) {
    return { isValid: false, error: 'Имя содержит недопустимые символы' };
  }
  
  return { isValid: true };
};

// Валидация email (если понадобится в будущем)
export const validateEmail = (email) => {
  if (!email) return { isValid: true }; // Неуказанный email допустим
  
  if (typeof email !== 'string') {
    return { isValid: false, error: 'Email должен быть текстом' };
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { isValid: false, error: 'Неверный формат email' };
  }
  
  return { isValid: true };
};

// Валидация номера телефона (если понадобится в будущем)
export const validatePhone = (phone) => {
  if (!phone) return { isValid: true }; // Неуказанный телефон допустим
  
  if (typeof phone !== 'string') {
    return { isValid: false, error: 'Телефон должен быть текстом' };
  }
  
  // Простая проверка формата номера телефона
  const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
  if (!phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''))) {
    return { isValid: false, error: 'Неверный формат номера телефона' };
  }
  
  return { isValid: true };
};

// Валидация URL (для изображений)
export const validateUrl = (url) => {
  if (!url) return { isValid: true }; // Неуказанный URL допустим
  
  try {
    new URL(url);
    return { isValid: true };
  } catch (error) {
    return { isValid: false, error: 'Неверный формат URL' };
  }
};

// Комплексная валидация профиля пользователя
export const validateUserProfile = (profile) => {
  const errors = {};
  
  if (profile.first_name !== undefined) {
    const nameValidation = validateName(profile.first_name);
    if (!nameValidation.isValid) {
      errors.firstName = nameValidation.error;
    }
  }
  
  if (profile.last_name !== undefined) {
    const lastNameValidation = validateName(profile.last_name);
    if (!lastNameValidation.isValid && lastNameValidation.error !== 'Имя обязательно') {
      errors.lastName = lastNameValidation.error;
    }
  }
  
  if (profile.username !== undefined) {
    const usernameValidation = validateUsername(profile.username);
    if (!usernameValidation.isValid) {
      errors.username = usernameValidation.error;
    }
  }
  
  if (profile.description !== undefined) {
    const descriptionValidation = validateDescription(profile.description);
    if (!descriptionValidation.isValid) {
      errors.description = descriptionValidation.error;
    }
  }
  
  if (profile.ntrp_level !== undefined) {
    const ntrpValidation = validateNtrpLevel(profile.ntrp_level);
    if (!ntrpValidation.isValid) {
      errors.ntrpLevel = ntrpValidation.error;
    }
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};