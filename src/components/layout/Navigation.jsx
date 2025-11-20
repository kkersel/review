import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Button from '../Button.jsx';
import styles from './Navigation.module.scss';

const Navigation = ({ user }) => {
  const navigate = useNavigate();
  const location = useLocation();
  
  const isAdmin = user?.username === 'INNV1';
  
  const navItems = [
    { path: '/', label: 'Главная', icon: '🏠' },
    { path: '/bookings', label: 'Бронирования', icon: '📅' },
    { path: '/partners', label: 'Партнеры', icon: '🎾' },
    { path: '/profile', label: 'Профиль', icon: '👤' },
    ...(isAdmin ? [{ path: '/admin', label: 'Админ', icon: '⚙️' }] : [])
  ];

  return (
    <div className={styles.navigation}>
      {navItems.map((item) => (
        <Button
          key={item.path}
          variant={location.pathname === item.path ? 'primary' : 'outline'}
          size="sm"
          className={styles.navButton}
          onClick={() => navigate(item.path)}
        >
          <span className={styles.icon}>{item.icon}</span>
          <span className={styles.label}>{item.label}</span>
        </Button>
      ))}
    </div>
  );
};

export default Navigation;