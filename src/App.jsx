import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { useSnackBar } from './hooks/useSnackBar.jsx';
import Navigation from './components/layout/Navigation';
import TelegramAuth from './components/TelegramAuth';
import styles from './App.module.scss';
import Skeleton from "./components/Skeleton.jsx";

const HomeScreen = lazy(() => import('./screens/HomeScreen'));
const ProfileScreen = lazy(() => import('./screens/ProfileScreen'));
const EditProfileScreen = lazy(() => import('./screens/EditProfileScreen'));
const CourtScreen = lazy(() => import('./screens/CourtScreen'));
const BookingScreen = lazy(() => import('./screens/BookingScreen'));
const AllBookingsScreen = lazy(() => import('./screens/AllBookingsScreen'));
const PartnersScreen = lazy(() => import('./screens/PartnersScreen'));
const AdminScreen = lazy(() => import('./screens/AdminScreen'));
const AddLocationScreen = lazy(() => import('./screens/AddLocationScreen'));
const AddCourtScreen = lazy(() => import('./screens/AddCourtScreen'));
const EditLocationScreen = lazy(() => import('./screens/EditLocationScreen'));
const EditCourtScreen = lazy(() => import('./screens/EditCourtScreen'));

const App = () => {
  const { user, loading, refreshUser } = useAuth();
  const { SnackBarComponent } = useSnackBar();
  
  // Обновляем данные пользователя при изменении initData
  useEffect(() => {
    const handleStorageChange = () => {
      refreshUser();
    };
    
    // Проверяем изменения в sessionStorage
    window.addEventListener('storage', handleStorageChange);
    
    // Обновляем пользователя при монтировании компонента
    if (!user && !loading) {
      refreshUser();
    }
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [user, loading, refreshUser]);

  // Компонент для прокрутки к началу страницы при изменении маршрута
  const ScrollToTop = () => {
    const { pathname } = useLocation();

    React.useEffect(() => {
      // Прокручиваем к началу страницы при изменении пути
      window.scrollTo(0, 0);
    }, [pathname]);

    return null;
  };


 // Инициализация Telegram WebApp
 useEffect(() => {
    if (window.Telegram?.WebApp) {
      const tg = window.Telegram.WebApp;
      
      // Устанавливаем цвет фона
      tg.setBackgroundColor('#f0f2f5');
      
      // Убираем заголовок
      tg.setHeaderColor('bg_color');
      
      // Готовим приложение к работе в WebApp
      tg.ready();
    }
  }, []);

  if (loading) {
    return (
      <div className={styles.loading}>
        <Skeleton width="100%" height="100vh" />
      </div>
    );
  }

  // Если пользователь не авторизован, показываем экран авторизации
  if (!user) {
    return (
      <div className={styles.authContainer}>
        <div className={styles.authContent}>
          <h1>Добро пожаловать!</h1>
          <p>Пожалуйста, авторизуйтесь через Telegram</p>
          <TelegramAuth />
        </div>
      </div>
    );
  }

  const isAdmin = user?.username === 'INNV1' || user?.is_admin || user?.id === 'INNV1';

  return (
    <div className={styles.app}>
      <Suspense fallback={<Skeleton width="100%" height="100vh" />}>
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/profile" element={<ProfileScreen />} />
          <Route path="/profile/edit" element={<EditProfileScreen />} />
          <Route path="/court/:id" element={<CourtScreen />} />
          <Route path="/booking/:courtId" element={<BookingScreen />} />
          <Route path="/bookings" element={<AllBookingsScreen />} />
          <Route path="/partners" element={<PartnersScreen />} />
          {isAdmin && <Route path="/admin" element={<AdminScreen />} />}
          {isAdmin && <Route path="/admin/add-location" element={<AddLocationScreen />} />}
          {isAdmin && <Route path="/admin/add-court" element={<AddCourtScreen />} />}
          {isAdmin && <Route path="/admin/edit-location/:locationId" element={<EditLocationScreen />} />}
          {isAdmin && <Route path="/admin/edit-court/:courtId" element={<EditCourtScreen />} />}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Suspense>
      <ScrollToTop />
      <Navigation user={user} />
      <SnackBarComponent />
    </div>
  );
};

export default App;