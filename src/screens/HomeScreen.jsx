import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { useSnackBar } from '../hooks/useSnackBar.jsx';
import CourtCard from '../components/common/CourtCard';
import Skeleton from '../components/Skeleton.jsx';
import Button from '../components/Button.jsx';
import Header from '../components/common/Header';
import dateUtils from '../utils/date';
import styles from './HomeScreen.module.scss';

const HomeScreen = () => {
  const navigate = useNavigate();
  const { user: authUser } = useAuth();
  const { showSnackBar } = useSnackBar();
  const { useCourts, useMyBookings, useUser, useCancelBooking } = useApi();
  
  // Используем хук для получения актуальных данных пользователя
 const initData = window.Telegram?.WebApp?.initData || sessionStorage.getItem('telegramInitData');
  const { data: userData } = useUser(initData);
  const displayUser = userData?.user || authUser;
  
  const courtsQuery = useCourts();
  const myBookingsQuery = useMyBookings(displayUser?.id);
  const cancelBookingMutation = useCancelBooking();
  
  const { data: courts, isLoading: courtsLoading } = courtsQuery;
 const { data: myBookings, isLoading: bookingsLoading } = myBookingsQuery;

  const handleCourtClick = (court) => {
    if (court && court.id) {
      navigate(`/court/${court.id}`);
    } else {
      console.error('Court ID is missing:', court);
    }
 };

  const handleBookingClick = (court) => {
    if (court && court.id) {
      navigate(`/booking/${court.id}`);
    } else {
      console.error('Court ID is missing:', court);
    }
 };
  
  const handleCancelBooking = async (bookingId) => {
   if (!window.confirm('Вы уверены, что хотите отменить это бронирование?')) {
     return;
   }
   
   try {
     const actualInitData = window.Telegram?.WebApp?.initData || sessionStorage.getItem('telegramInitData');
     await cancelBookingMutation.mutateAsync({
       bookingId,
       userId: displayUser.id,
       initData: actualInitData
     });
     showSnackBar('Бронирование успешно отменено', 'success');
   } catch (error) {
     console.error('Error canceling booking:', error);
     
     // Обработка различных типов ошибок при отмене бронирования
     let errorMessage = 'Ошибка при отмене бронирования';
     
     if (error.message) {
       if (error.message.includes('Unauthorized')) {
         errorMessage = 'У вас нет прав для отмены этого бронирования';
       } else if (error.message.includes('No initData available')) {
         errorMessage = 'Ошибка аутентификации. Пожалуйста, перезапустите приложение.';
       } else {
         errorMessage += ': ' + error.message;
       }
     }
     
     showSnackBar(errorMessage, 'error');
   }
};

  return (
    <div className={styles.homeScreen}>
      <Header title="Главная" />
      
      {bookingsLoading ? (
        <div className={styles.currentBookingSection}>
          <Skeleton height="80px" borderRadius="var(--radius-lg)" />
        </div>
      ) : myBookings?.bookings && myBookings.bookings.length > 0 ? (
        <div className={styles.currentBookingSection}>
          <h3>Ваши бронирования</h3>
          {myBookings.bookings.map(booking => (
            <div key={booking.id} className={styles.currentBookingCard}>
              <div className={styles.bookingInfo}>
                <div className={styles.courtName}>{booking.court?.name}</div>
                <div className={styles.bookingTime}>
                  {dateUtils.formatDate(booking.date)} в {dateUtils.formatTime(booking.start_time)}
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (booking.court_id) {
                    navigate(`/court/${booking.court_id}`);
                  } else {
                    console.error('Court ID is missing for booking:', booking);
                  }
                }}
              >
                Подробнее
              </Button>
            </div>
          ))}
        </div>
      ) : null}
      
      <div className={styles.courtsSection}>
        <div className={styles.sectionHeader}>
          <h3>Доступные корты</h3>
        </div>
        
        {courtsLoading ? (
          <div className={styles.courtsGrid}>
            {[...Array(3)].map((_, index) => (
              <div key={index} className={styles.courtCardSkeleton}>
                <Skeleton height="250px" borderRadius="var(--radius-lg)" />
              </div>
            ))}
          </div>
        ) : courts?.courts && courts.courts.length > 0 ? (
          <div className={styles.courtsGrid}>
            {courts.courts.map(court => (
              <CourtCard
                key={court.id}
                court={court}
                onBookNow={handleBookingClick}
                onViewDetails={handleCourtClick}
                user={displayUser}
                myBookings={myBookings?.bookings || []}
                selectedDate={null}
              />
            ))}
          </div>
        ) : (
          <div className={styles.emptyState}>
            {courtsLoading ? (
              <p>Загрузка кортов...</p>
            ) : (
              <p>Нет доступных кортов</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default HomeScreen;