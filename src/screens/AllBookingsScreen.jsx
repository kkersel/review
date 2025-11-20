import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { useSnackBar } from '../hooks/useSnackBar.jsx';
import Button from '../components/Button.jsx';
import BookingCard from '../components/common/BookingCard';
import Skeleton from '../components/Skeleton.jsx';
import Calendar from '../components/Calendar.jsx';
import dateUtils from '../utils/date';
import Header from '../components/common/Header';
import styles from './AllBookingsScreen.module.scss';

const AllBookingsScreen = () => {
 const navigate = useNavigate();
  const { user } = useAuth();
  const { showSnackBar } = useSnackBar();
  const { useBookings } = useApi();
  
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  
  const { data: bookingsData, isLoading: bookingsLoading } = useBookings(selectedDate);
  
  const allBookings = bookingsData?.bookings || [];
  
  // Группируем бронирования по датам
  const bookingsByDate = {};
  allBookings.forEach(booking => {
    if (!bookingsByDate[booking.date]) {
      bookingsByDate[booking.date] = [];
    }
    bookingsByDate[booking.date].push(booking);
  });
  
  // Сортируем даты
  const sortedDates = Object.keys(bookingsByDate).sort((a, b) => new Date(a) - new Date(b));
  
  if (bookingsLoading) {
    return (
      <div className={styles.allBookingsScreen}>
        <Header title="Все бронирования"/>
        
        <div className={styles.content}>
          {[...Array(3)].map((_, index) => (
            <Skeleton key={index} height="100px" borderRadius="var(--radius-lg)" style={{ marginBottom: 'var(--spacing-sm)' }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.allBookingsScreen}>
      <Header title="Все бронирования"/>
      
      <div className={styles.filters}>
        <Calendar 
          selectedDate={selectedDate}
          onDateSelect={setSelectedDate}
          minDate={new Date().toISOString().split('T')[0]}
        />
      </div>
      
      <div className={styles.bookingsList}>
        {sortedDates.length > 0 ? (
          sortedDates.map(date => (
            <div key={date} className={styles.dateSection}>
              <h3 className={styles.dateTitle}>
                {dateUtils.formatDateWithWeekday(date)}
              </h3>
              
              <div className={styles.bookingsForDate}>
                {bookingsByDate[date].map(booking => (
                  <BookingCard 
                    key={booking.id} 
                    booking={booking} 
                    user={user}
                  />
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className={styles.emptyState}>
            <p>Нет бронирований на выбранную дату</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AllBookingsScreen;