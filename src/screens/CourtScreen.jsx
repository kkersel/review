import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { useSnackBar } from '../hooks/useSnackBar.jsx';
import Button from '../components/Button.jsx';
import BookingCard from '../components/common/BookingCard';
import Skeleton from '../components/Skeleton.jsx';
import Calendar from '../components/Calendar.jsx';
import dateUtils from '../utils/date';
import Header from '../components/common/Header';
import styles from './CourtScreen.module.scss';

const CourtScreen = () => {
  const navigate = useNavigate();
  const { id: courtId } = useParams();
  console.log('CourtScreen - courtId from useParams:', courtId, typeof courtId);
  const { user } = useAuth();
  const { showSnackBar } = useSnackBar();
  const { useCourt, useBookings, useCancelBooking } = useApi();
  
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  
  // Проверяем, что courtId определен, не является строкой "undefined" и является числом
 console.log('CourtScreen - courtId before processing:', courtId);
  const courtIdNumber = courtId && courtId !== 'undefined' && courtId !== 'null' && !isNaN(courtId) && parseInt(courtId) > 0 ? parseInt(courtId) : null;
  console.log('CourtScreen - courtIdNumber after processing:', courtIdNumber);
  
  const { data: courtData, isLoading: courtLoading } = courtIdNumber ? useCourt(courtIdNumber) : { data: null, isLoading: false };
  const { data: bookingsData, isLoading: bookingsLoading } = courtIdNumber ? useBookings(selectedDate, courtIdNumber) : { data: null, isLoading: false };
  
  const cancelBookingMutation = useCancelBooking();
  
  const court = courtData?.court;
  const bookings = bookingsData?.bookings || [];
  
  const courtBookings = courtIdNumber ? bookings.filter(booking => booking.court_id === courtIdNumber) : [];
  
  const handleCancelBooking = async (bookingId) => {
    if (window.confirm('Вы уверены, что хотите отменить это бронирование?')) {
      try {
        const actualInitData = window.Telegram?.WebApp?.initData || sessionStorage.getItem('telegramInitData');
        await cancelBookingMutation.mutateAsync({
          bookingId,
          userId: user.id,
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
    }
  };
  
  if (!courtIdNumber) {
    console.log('CourtScreen - No courtIdNumber, showing error message. courtId was:', courtId);
    return (
      <div className={styles.courtScreen}>
        <Header title="Ошибка" showBackButton={true} />
        <div className={styles.errorContainer}>
          <p>Неверный идентификатор корта. Пожалуйста, вернитесь назад и попробуйте снова.</p>
        </div>
      </div>
    );
  }

  if (courtLoading || bookingsLoading) {
    return (
      <div className={styles.courtScreen}>
        <Header title="Информация о корте" showBackButton={true} />
        
        <div className={styles.courtInfo}>
          <Skeleton height="200px" borderRadius="var(--radius-lg)" />
          <Skeleton height="100px" borderRadius="var(--radius-lg)" style={{ marginTop: 'var(--spacing-lg)' }} />
        </div>
        
        <div className={styles.bookingsSection}>
          <Skeleton height="300px" borderRadius="var(--radius-lg)" style={{ marginTop: 'var(--spacing-lg)' }} />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.courtScreen}>
      <Header title={court?.name || "Корт"} showBackButton={true} />
      
      <div className={styles.courtInfo}>
        <div className={styles.imageContainer}>
          {court?.image_url ? (
            <img 
              src={court.image_url} 
              alt={court.name}
              className={styles.image}
            />
          ) : (
            <div className={styles.imagePlaceholder}>
              <span className={styles.imagePlaceholderText}>Фото корта</span>
            </div>
          )}
        </div>
        
        <div className={styles.details}>
          <h3>Информация о корте</h3>
          {court?.location ? (
            <>
              <p><strong>Место:</strong> {court.location.name || 'Не указано'}</p>
              <p><strong>Адрес:</strong> {court.location.address || 'Не указан'}</p>
            </>
          ) : (
            <>
              <p><strong>Место:</strong> <span className={styles.missingInfo}>Не указано</span></p>
              <p><strong>Адрес:</strong> <span className={styles.missingInfo}>Не указан</span></p>
            </>
          )}
          <p><strong>Тип покрытия:</strong> {court?.court_type || 'Не указан'}</p>
          {court?.description && (
            <p><strong>Описание:</strong> {court.description}</p>
          )}
          
          {/* Добавляем отображение дополнительной информации о корте */}
          <div className={styles.courtDetails}>
            <p><strong>Цена за час:</strong> {court?.hourly_rate ? `${court.hourly_rate} ₽` : 'Не указана'}</p>
            <p><strong>Освещение:</strong> {court?.has_lighting !== undefined ? (court.has_lighting ? 'Да' : 'Нет') : 'Не указано'}</p>
            <p><strong>Покрытие:</strong> {court?.surface_type || 'Не указано'}</p>
            <p><strong>Тип корта:</strong> {court?.court_category || 'Не указано'}</p>
            {court?.booking_rules && (
              <p><strong>Правила бронирования:</strong> {court.booking_rules}</p>
            )}
            {court?.amenities && (
              <p><strong>Удобства:</strong> {court.amenities}</p>
            )}
          </div>
          
          <div className={styles.actionButtons}>
            <Button
              variant="primary"
              onClick={() => courtIdNumber && navigate(`/booking/${courtIdNumber}`)}
              disabled={!courtIdNumber}
            >
              Забронировать
            </Button>
          </div>
        </div>
      </div>
      
      <div className={styles.bookingsSection}>
        <h3>Бронирования на {dateUtils.formatDate(selectedDate)}</h3>
        <Calendar
          selectedDate={selectedDate}
          onDateSelect={setSelectedDate}
          minDate={new Date().toISOString().split('T')[0]}
        />
        
        {courtBookings.length > 0 ? (
          <div className={styles.bookingsList}>
            {courtBookings.map(booking => (
              <BookingCard
                key={booking.id}
                booking={booking}
                user={user}
                onCancel={handleCancelBooking}
              />
            ))}
          </div>
        ) : (
          <div className={styles.noBookings}>
            <p>На выбранную дату нет бронирований</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CourtScreen;