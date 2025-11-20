import { useState, useEffect, useContext, createContext } from 'react';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Функция для проверки аутентификации через Telegram WebApp или Web Widget
  const checkAuth = async () => {
    let initData = null;
    let loginType = 'browser';
    
    // Проверяем, есть ли Telegram WebApp
    const tg = window.Telegram?.WebApp;
    if (tg && tg.initData) {
      initData = tg.initData;
      loginType = 'webApp';
    } else {
      // Проверяем, есть ли данные аутентификации из Telegram Login Widget
      const savedInitData = sessionStorage.getItem('telegramInitData');
      if (savedInitData) {
        initData = savedInitData;
        // Определяем тип входа на основе данных
        loginType = window.Telegram?.WebApp?.initData ? 'webApp' : 'browser';
      }
    }
    
    if (initData) {
      try {
        // Отправляем initData на наш серверный API маршрут для валидации
        const response = await fetch('/api/auth/telegram', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            initData,
            loginType
          }),
        });
        
        const data = await response.json();
        
        if (response.ok) {
          setUser(data.user);
          // Сохраняем initData в sessionStorage для последующего использования
          if (initData && !sessionStorage.getItem('telegramInitData')) {
            sessionStorage.setItem('telegramInitData', initData);
          }
        } else {
          console.error('Auth validation failed:', data.error);
          // Если данные недействительны, удаляем их
          sessionStorage.removeItem('telegramInitData');
        }
      } catch (error) {
        console.error('Error validating user:', error);
        sessionStorage.removeItem('telegramInitData');
      }
    }
    
    setLoading(false);
  };

  useEffect(() => {
    checkAuth();
  }, []);

  // Функция для входа пользователя
  const login = (userData) => {
    setUser(userData);
    setLoading(false);
  };

  // Функция для выхода из системы
  const logout = () => {
    setUser(null);
    sessionStorage.removeItem('telegramInitData');
    // Если используется Telegram WebApp, можно вызвать дополнительные методы
    if (window.Telegram?.WebApp) {
      // Опционально: сбросить данные WebApp
    }
  };

  // Функция для обновления данных пользователя
  const refreshUser = async () => {
    const initData = window.Telegram?.WebApp?.initData || sessionStorage.getItem('telegramInitData');
    if (initData) {
      try {
        const loginType = window.Telegram?.WebApp?.initData ? 'webApp' : 'browser';
        // Отправляем initData на наш серверный API маршрут для валидации
        const response = await fetch('/api/auth/telegram', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            initData,
            loginType
          }),
        });
        
        const data = await response.json();
        
        if (response.ok) {
          setUser(data.user);
          return data.user;
        }
      } catch (error) {
        console.error('Error refreshing user:', error);
      }
    }
    return null;
  };

  const value = {
    user,
    loading,
    login,
    logout,
    setUser,
    refreshUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};