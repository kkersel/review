import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../hooks/useAuth';

const TelegramAuth = () => {
  const { login } = useAuth();
  const authRef = useRef(null);
  const [isWebApp, setIsWebApp] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    // Проверяем, является ли это WebApp
    const checkWebApp = async () => {
      // Проверяем, является ли это WebApp
      const tg = window.Telegram?.WebApp;
      setIsWebApp(!!tg && !!tg.initData);
      setChecked(true);
    };

    checkWebApp();
  }, []);

  useEffect(() => {
    // Загружаем Telegram SDK для Web Widget только если пользователь не в WebApp
    if (checked && !isWebApp) {
      const botName = import.meta.env.VITE_TELEGRAM_BOT_NAME;
      if (!botName) {
        console.error('VITE_TELEGRAM_BOT_NAME is not defined in environment variables');
        return;
      }

      // Загружаем Telegram SDK для Web Widget
      const script = document.createElement('script');
      script.src = 'https://telegram.org/js/telegram-widget.js?22';
      script.async = true;
      script.setAttribute('data-telegram-login', botName);
      script.setAttribute('data-size', 'large');
      script.setAttribute('data-onauth', 'onTelegramAuth(user)');
      script.setAttribute('data-request-access', 'write');
      
      // Определяем функцию обратного вызова
      window.onTelegramAuth = async (user) => {
        // Telegram Login Widget передает объект с полями, включая hash
        // Формируем правильную строку initData из полученных данных
        const params = new URLSearchParams();
        params.append('id', user.id);
        params.append('first_name', user.first_name);
        if (user.last_name) params.append('last_name', user.last_name);
        if (user.username) params.append('username', user.username);
        if (user.photo_url) params.append('photo_url', user.photo_url);
        params.append('auth_date', user.auth_date);
        params.append('hash', user.hash);
        
        const initData = params.toString();
        
        // Сохраняем initData в sessionStorage
        sessionStorage.setItem('telegramInitData', initData);
        
        try {
          // Отправляем initData на наш серверный API маршрут для валидации
          const response = await fetch('/api/auth/telegram', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              initData,
              loginType: 'browser'
            }),
          });
          
          const data = await response.json();
          
          if (response.ok) {
            login(data.user);
          } else {
            console.error('Failed to validate user:', data.error);
          }
        } catch (error) {
          console.error('Error validating user:', error);
        }
      };
      
      // Добавляем обработчик ошибок для скрипта
      script.onerror = () => {
        console.error('Failed to load Telegram widget script');
      };
      
      document.body.appendChild(script);
      
      // Убедимся, что виджет вставлен в правильное место
      const interval = setInterval(() => {
        const widget = document.querySelector('iframe[scrolling="no"]');
        if (widget && authRef.current && !authRef.current.contains(widget)) {
          authRef.current.appendChild(widget);
          clearInterval(interval);
        }
      }, 500);

      return () => {
        clearInterval(interval);
        document.body.removeChild(script);
        delete window.onTelegramAuth;
      };
    }
  }, [login, isWebApp, checked]);

  if (!checked) {
    return <div>Проверка типа входа...</div>;
  }

  if (isWebApp) {
    return <div>Вы уже авторизованы через Telegram WebApp</div>;
  }

  return (
    <div>
      <div ref={authRef} className="telegram-login-widget">
        {/* Контейнер для виджета будет создан автоматически */}
      </div>
      <p style={{ marginTop: '10px', fontSize: '14px', color: '#66', textAlign: 'center' }}>
        Если кнопка авторизации не работает, проверьте настройки домена в BotFather
      </p>
    </div>
  );
};

export default TelegramAuth;