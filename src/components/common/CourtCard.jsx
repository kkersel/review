import React from 'react';
import Button from '../Button.jsx';
import Skeleton from '../Skeleton.jsx';
import dateUtils from '../../utils/date';
import styles from './CourtCard.module.scss';

const CourtCard = ({ court, onBookNow, onViewDetails, user, myBookings = [], selectedDate = null, loading = false }) => {
  if (loading) {
    return (
      <div className={styles.courtCard}>
        <Skeleton height="200px" borderRadius="var(--radius-lg)" />
        <div className={styles.info}>
          <Skeleton width="70%" height="1.5rem" marginBottom="var(--spacing-sm)" />
          <Skeleton width="90%" height="1rem" marginBottom="var(--spacing-md)" />
          <div className={styles.actions}>
            <Skeleton width="100%" height="40px" borderRadius="var(--radius-md)" />
          </div>
        </div>
      </div>
    );
  }

  const hasBookingOnSameDate = selectedDate
    ? myBookings.some(booking =>
        booking.court_id === court.id &&
        booking.date === selectedDate &&
        booking.status === 'active'
      )
    : false;

  const weeklyBookingsCount = myBookings.filter(booking =>
    booking.court_id === court.id &&
    booking.status === 'active'
  ).length;

  const hasReachedWeeklyLimit = weeklyBookingsCount >= 7;

  const isDisabled = hasBookingOnSameDate || hasReachedWeeklyLimit;

  return (
    <div className={styles.courtCard}>
      <div className={styles.imageContainer}>
        {court.image_url ? (
          <img 
            src={court.image_url} 
            alt={court.name} 
            className={styles.image}
          />
        ) : (
          <div className={styles.imagePlaceholder}>
            <div className={styles.imagePlaceholderText}>Фото корта</div>
          </div>
        )}
      </div>
      
      <div className={styles.info}>
        <h3 className={styles.name}>{court.name}</h3>
        <p className={styles.location}>{court.location?.name} - {court.location?.address}</p>
        <p className={styles.type}>{court.court_type}</p>
        
        {court.description && (
          <p className={styles.description}>{court.description}</p>
        )}
        
        <div className={styles.actions}>
          <Button 
            variant="primary" 
            onClick={() => onBookNow(court)}
            className={styles.bookButton}
            disabled={isDisabled}
          >
            {hasBookingOnSameDate ? 'У вас уже есть бронь на эту дату' :
             hasReachedWeeklyLimit ? 'Достигнут лимит бронирований (7 в неделю)' : 'Забронировать'}
          </Button>
          
          <Button 
            variant="outline" 
            onClick={() => onViewDetails(court)}
            className={styles.detailsButton}
          >
            Подробнее
          </Button>
        </div>
        
        {(hasBookingOnSameDate || hasReachedWeeklyLimit) && (
          <div className={styles.currentBooking}>
            <h4>Ваши брони:</h4>
            {myBookings
              .filter(booking => booking.court_id === court.id && booking.status === 'active')
              .map(booking => (
                <p key={booking.id}>
                  {dateUtils.formatDate(booking.date)} в {dateUtils.formatTime(booking.start_time)}
                </p>
              ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CourtCard;