import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApi } from '../../hooks/useApi';
import Button from '../Button.jsx';
import dateUtils from '../../utils/date';
import styles from './BookingCard.module.scss';

const BookingCard = ({ booking, user, onCancel, loading = false }) => {
  const navigate = useNavigate();
  const { useCancelBooking } = useApi();
  
  const cancelBookingMutation = useCancelBooking();
  
  const isUserBooking = user && booking.user_id === user.id;
  
  const handleUserClick = () => {
    if (booking.user?.username) {
      const telegramUrl = `https://t.me/${booking.user.username}`;
      window.open(telegramUrl, '_blank');
    }
  };

  if (loading) {
    return (
      <div className={styles.bookingCard}>
        <div className={styles.userInfo}>
          <div className={styles.avatarSkeleton}></div>
          <div className={styles.userInfoText}>
            <div className={styles.nameSkeleton}></div>
            <div className={styles.usernameSkeleton}></div>
          </div>
        </div>
        <div className={styles.bookingDetails}>
          <div className={styles.timeSkeleton}></div>
          <div className={styles.courtSkeleton}></div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.bookingCard} ${isUserBooking ? styles.ownBooking : ''}`}>
      <div className={styles.userInfo} onClick={handleUserClick}>
        {booking.user?.avatar_url ? (
          <img 
            src={booking.user.avatar_url} 
            alt={booking.user.first_name}
            className={styles.avatar}
          />
        ) : (
          <div className={styles.avatarPlaceholder}>
            {booking.user?.first_name?.charAt(0) || '?'}
          </div>
        )}
        <div className={styles.userInfoText}>
          <div className={styles.name}>
            {booking.user?.first_name} {booking.user?.last_name}
          </div>
          {booking.user?.username && (
            <div className={styles.username}>@{booking.user.username}</div>
          )}
          {booking.user?.ntrp_level && (
            <div className={styles.ntrpLevel}>NTRP: {booking.user.ntrp_level}</div>
          )}
        </div>
      </div>
      
      <div className={styles.bookingDetails}>
        <div className={styles.time}>{dateUtils.formatTime(booking.start_time)} - {dateUtils.formatTime(booking.end_time)}</div>
        <div className={styles.date}>{dateUtils.formatDate(booking.date)}</div>
        <div className={styles.court}>{booking.court?.name}</div>
      </div>
      
      {isUserBooking && onCancel && (
        <div className={styles.actions}>
          <Button 
            variant="danger" 
            size="sm"
            onClick={() => onCancel(booking.id)}
            disabled={cancelBookingMutation.isLoading}
          >
            {cancelBookingMutation.isLoading ? 'Отмена...' : 'Отменить'}
          </Button>
        </div>
      )}
    </div>
  );
};

export default BookingCard;