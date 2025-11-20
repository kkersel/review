// Константы приложения

export const API_ENDPOINTS = {
  USERS: '/api/users',
  COURTS: '/api/courts',
  LOCATIONS: '/api/locations',
  BOOKINGS: '/api/bookings',
  VALIDATE: '/api/validate',
  NTRP: '/api/ntrp'
};

export const CACHE_KEYS = {
  USER: 'user',
  USERS: 'users',
  COURTS: 'courts',
  LOCATIONS: 'locations',
  BOOKINGS: 'bookings',
  MY_BOOKINGS: 'my_bookings',
  PARTNERS: 'partners'
};

export const THEMES = {
  LIGHT: 'light',
  DARK: 'dark'
};

// NTRP levels from 1.0 to 7.0 with 0.5 step
export const NTRP_LEVELS = [1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0];

export const TIME_SLOTS = Array.from({ length: 14 }, (_, i) => {
  const hour = i + 9; // 9 утра до 22 часов (23-00)
  return {
    start: `${hour.toString().padStart(2, '0')}:00`,
    end: `${(hour + 1).toString().padStart(2, '0')}:00`,
    label: `с ${hour.toString().padStart(2, '0')}:00 до ${(hour + 1).toString().padStart(2, '0')}:00`
  };
});

export const COURT_TYPES = [
  { value: 'hard', label: 'Хард' },
  { value: 'clay', label: 'Грунт' },
  { value: 'grass', label: 'Трава' },
  { value: 'carpet', label: 'Ковер' }
];