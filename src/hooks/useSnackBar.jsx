import { useState, useCallback, useRef, useEffect } from 'react';
import SnackBar from '../components/SnackBar';

const useSnackBar = () => {
  const [snackBarState, setSnackBarState] = useState({
    visible: false,
    message: '',
    type: 'info'
  });
  const timeoutRef = useRef(null);

  const showSnackBar = useCallback((message, type = 'info', duration = 2000) => {
    // Очищаем предыдущий таймер, если он был
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    setSnackBarState({
      visible: true,
      message,
      type
    });

    // Автоматически скрываем через заданное время
    timeoutRef.current = setTimeout(() => {
      setSnackBarState(prev => ({
        ...prev,
        visible: false
      }));
    }, duration);
  }, []);

  const hideSnackBar = useCallback(() => {
    // Очищаем таймер, чтобы избежать автоматического скрытия
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    
    setSnackBarState(prev => ({
      ...prev,
      visible: false
    }));
  }, []);

  // Функция для перехвата alert и преобразования в SnackBar
 useEffect(() => {
    // Сохраняем оригинальный alert
    const originalAlert = window.alert;
    
    // Переопределяем alert
    window.alert = (message) => {
      showSnackBar(message, 'info');
    };
    
    // Восстанавливаем оригинальный alert при размонтировании
    return () => {
      window.alert = originalAlert;
    };
  }, [showSnackBar]);

  const SnackBarComponent = () => {
    return (
      <SnackBar
        message={snackBarState.message}
        type={snackBarState.type}
        visible={snackBarState.visible}
        onClose={hideSnackBar}
      />
    );
 };

  return {
    showSnackBar,
    hideSnackBar,
    SnackBarComponent,
    snackBarState
  };
};

export { useSnackBar };