import React, { useState, useEffect, useRef } from 'react';
import styles from './SnackBar.module.scss';

const SnackBar = ({ message, type = 'info', visible, onClose }) => {
  const [show, setShow] = useState(false);
  const [closing, setClosing] = useState(false);
  const timeoutRef = useRef(null);

  useEffect(() => {
    if (visible) {
      setShow(true);
      setClosing(false);
      
      // Автоматически скрываем через 2 секунды
      timeoutRef.current = setTimeout(() => {
        handleClose();
      }, 2000);
    } else {
      handleClose();
    }
    
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [visible]);

  const handleClose = () => {
    setClosing(true);
    const timer = setTimeout(() => {
      setShow(false);
      setClosing(false);
      onClose && onClose();
    }, 300); // Время анимации
    
    // Очищаем предыдущий таймер, если он был
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = null;
    
    return () => clearTimeout(timer);
  };

  if (!show) return null;

  return (
    <div
      className={`${styles.snackbar} ${styles[type]} ${closing ? styles.closing : styles.show}`}
      onClick={handleClose}
    >
      <div className={styles.content}>
        <span className={styles.message}>{message}</span>
        <span className={styles.swipeHint}>смахните, чтобы закрыть</span>
      </div>
    </div>
  );
};

export default SnackBar;