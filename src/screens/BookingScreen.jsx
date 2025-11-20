import React, {useState, useEffect} from 'react';
import {useNavigate, useParams} from 'react-router-dom';
import {useApi} from '../hooks/useApi';
import {useAuth} from '../hooks/useAuth';
import {useSnackBar} from '../hooks/useSnackBar.jsx';
import {bookingService} from '../services/booking';
import Button from '../components/Button.jsx';
import Calendar from '../components/Calendar.jsx';
import Skeleton from '../components/Skeleton.jsx';
import Header from '../components/common/Header';
import dateUtils from '../utils/date';
import styles from './BookingScreen.module.scss';

const BookingScreen = () => {
    const navigate = useNavigate();
    const {courtId} = useParams();
    const {user} = useAuth();
    const {showSnackBar} = useSnackBar();
    const {useCourt, useBookings, useBookCourt} = useApi();

    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [selectedTime, setSelectedTime] = useState('');
    const [availableSlots, setAvailableSlots] = useState([]);
    const [loadingSlots, setLoadingSlots] = useState(false);
    const [hasBooking, setHasBooking] = useState(false);
    const [bookingLimitReached, setBookingLimitReached] = useState(false);

    const {data: courtData, isLoading: courtLoading} = useCourt(courtId);
    const {data: bookingsData, isLoading: bookingsLoading} = useBookings(selectedDate, courtId);
    const bookCourtMutation = useBookCourt();

    const court = courtData?.court;
    const bookings = bookingsData?.bookings || [];

    // Загружаем доступные слоты при изменении даты
    useEffect(() => {
        const fetchAvailableSlots = async () => {
            if (courtId && selectedDate) {
                setLoadingSlots(true);
                const result = await bookingService.getAvailableTimes(courtId, selectedDate);
                if (result.ok) {
                    setAvailableSlots(result.times);
                } else {
                    console.error('Error fetching available times:', result.error);
                    setAvailableSlots([]);
                }
                setLoadingSlots(false);
            }
        };

        fetchAvailableSlots();
    }, [courtId, selectedDate]);

    // Проверяем, есть ли у пользователя уже бронь на этот корт в этот день
    useEffect(() => {
        const checkUserBooking = async () => {
            if (user?.id && courtId && selectedDate) {
                const result = await bookingService.hasBooking(user.id, courtId, selectedDate);
                if (result.ok) {
                    setHasBooking(result.hasBooking);
                }
            }
        };

        checkUserBooking();
    }, [user?.id, courtId, selectedDate]);

    // Функция для группировки временных слотов по периодам дня
    const renderTimeSlotsByPeriod = (slots) => {
        const morningSlots = slots.filter(time => {
            const hour = parseInt(time.split(':')[0]);
            return hour >= 7 && hour < 11;
        });

        const daySlots = slots.filter(time => {
            const hour = parseInt(time.split(':')[0]);
            return hour >= 12 && hour < 18;
        });

        const eveningSlots = slots.filter(time => {
            const hour = parseInt(time.split(':')[0]);
            return hour >= 18 && hour < 23;
        });

        return (
            <>
                {morningSlots.length > 0 && (
                    <div className={styles.timePeriod}>
                        <h4 className={styles.periodTitle}>Утро</h4>
                        <div className={styles.periodSlots}>
                            {morningSlots.map(time => (
                                <button
                                    key={`morning-${time}`}
                                    className={`${styles.timeSlot} ${selectedTime === time ? styles.selected : ''}`}
                                    onClick={() => handleTimeSelect(time)}
                                    disabled={hasBooking || bookingLimitReached}
                                >
                                    {time}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {daySlots.length > 0 && (
                    <div className={styles.timePeriod}>
                        <h4 className={styles.periodTitle}>День</h4>
                        <div className={styles.periodSlots}>
                            {daySlots.map(time => (
                                <button
                                    key={`day-${time}`}
                                    className={`${styles.timeSlot} ${selectedTime === time ? styles.selected : ''}`}
                                    onClick={() => handleTimeSelect(time)}
                                    disabled={hasBooking || bookingLimitReached}
                                >
                                    {time}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {eveningSlots.length > 0 && (
                    <div className={styles.timePeriod}>
                        <h4 className={styles.periodTitle}>Вечер</h4>
                        <div className={styles.periodSlots}>
                            {eveningSlots.map(time => (
                                <button
                                    key={`evening-${time}`}
                                    className={`${styles.timeSlot} ${selectedTime === time ? styles.selected : ''}`}
                                    onClick={() => handleTimeSelect(time)}
                                    disabled={hasBooking || bookingLimitReached}
                                >
                                    {time}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </>
        );
    };

    // Проверяем лимиты бронирования
    useEffect(() => {
        const checkBookingLimits = async () => {
            if (user?.id && courtId && selectedDate && selectedTime) {
                // Рассчитываем end_time (бронирование на 1 час)
                const [startHour, startMinute] = selectedTime.split(':').map(Number);
                const endHour = startHour + 1;
                const endTime = `${endHour.toString().padStart(2, '0')}:${startMinute.toString().padStart(2, '0')}`;

                const result = await bookingService.checkBookingLimits(user.id, selectedDate, courtId, selectedTime, endTime);
                setBookingLimitReached(!result.ok);
            } else if (user?.id && courtId && selectedDate && !selectedTime) {
                // Если время не выбрано, сбрасываем ограничение
                setBookingLimitReached(false);
            }
        };

        checkBookingLimits();
    }, [user?.id, courtId, selectedDate, selectedTime]);

    const handleDateSelect = (date) => {
        setSelectedDate(date);
        setSelectedTime(''); // Сбрасываем выбранное время при смене даты
    };

    const handleTimeSelect = (time) => {
        setSelectedTime(time);
    };


    const handleBooking = async () => {
        if (!selectedTime) {
            showSnackBar('Пожалуйста, выберите время', 'error');
            return;
        }

        if (bookingLimitReached) {
            showSnackBar('Вы достигли лимита бронирований. Пожалуйста, отмените предыдущие бронирования, если хотите создать новое.', 'error');
            return;
        }

        if (!user || !selectedDate || !selectedTime || !courtId) return;

        try {
            const initData = window.Telegram?.WebApp?.initData || sessionStorage.getItem('telegramInitData');
            // Ensure we have the correct initData format for both WebApp and browser
            const actualInitData = initData || sessionStorage.getItem('telegramInitData');
            await bookCourtMutation.mutateAsync({
                date: selectedDate,
                startTime: selectedTime,
                courtId: parseInt(courtId),
                userId: user.id,
                initData: actualInitData
            });

            // Обновляем список доступных слотов после успешного бронирования
            setAvailableSlots(prevSlots => prevSlots.filter(time => time !== selectedTime));
            showSnackBar('Бронирование успешно создано!', 'success');

            // Возвращаемся на главный экран после успешного бронирования
            navigate('/');
        } catch (error) {
            console.error('Error booking court:', error);
            
            // Обработка различных типов ошибок
            let errorMessage = 'Ошибка при бронировании корта';
            
            if (error.message) {
                // Проверяем тип ошибки по сообщению
                if (error.message.includes('weekly booking limit')) {
                    errorMessage = 'Вы достигли недельного лимита бронирований для этого корта (7 в неделю)';
                } else if (error.message.includes('already have a booking for this court on this date')) {
                    errorMessage = 'У вас уже есть бронирование для этого корта на эту дату';
                } else if (error.message.includes('already have an active booking at this time on a different court')) {
                    errorMessage = 'У вас уже есть бронирование на другом корте в это время';
                } else if (error.message.includes('No initData available')) {
                    errorMessage = 'Ошибка аутентификации. Пожалуйста, перезапустите приложение.';
                } else if (error.message.includes('constraint')) {
                    errorMessage = 'Выбранное время уже занято. Пожалуйста, выберите другое время.';
                } else {
                    errorMessage += ': ' + error.message;
                }
            }
            
            showSnackBar(errorMessage, 'error');
        }
    };

    if (courtLoading || bookingsLoading) {
        return (
            <div className={styles.bookingScreen}>
                <Header title="Бронирование корта" showBackButton={true} />

                <div className={styles.content}>
                    <Skeleton height="200px" borderRadius="var(--radius-lg)"/>
                    <Skeleton height="400px" borderRadius="var(--radius-lg)" style={{marginTop: 'var(--spacing-lg)'}}/>
                    <Skeleton height="80px" borderRadius="var(--radius-lg)" style={{marginTop: 'var(--spacing-lg)'}}/>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.bookingScreen}>
            <Header title="Бронирование корта" showBackButton={true} />

            <div className={styles.courtInfo}>
                <h3>{court?.name}</h3>
                <p>{court?.location?.name} - {court?.location?.address}</p>
                <p>Тип: {court?.court_type}</p>
            </div>

            <div className={styles.bookingSection}>
                <h3>Выберите дату</h3>
                <Calendar
                    selectedDate={selectedDate}
                    onDateSelect={handleDateSelect}
                    minDate={new Date().toISOString().split('T')[0]}
                />
            </div>

            {selectedDate && (
                <div className={styles.timeSection}>
                    <h3>Доступное время</h3>
                    {loadingSlots ? (
                        <div className={styles.loadingSlots}>
                            <Skeleton height="40px" style={{margin: '5px 0'}}/>
                            <Skeleton height="40px" style={{margin: '5px 0'}}/>
                            <Skeleton height="40px" style={{margin: '5px 0'}}/>
                        </div>
                    ) : (
                        <div className={styles.timeSlots}>
                            {availableSlots.length > 0 ? (
                                <>
                                    {renderTimeSlotsByPeriod(availableSlots)}
                                </>
                            ) : (
                                <p className={styles.noSlots}>Нет доступного времени для бронирования</p>
                            )}
                        </div>
                    )}
                </div>
            )}

            {selectedTime && !hasBooking && !bookingLimitReached && (
                <div className={styles.confirmSection}>
                    <p>Вы выбрали: {dateUtils.formatDate(selectedDate)} в {dateUtils.formatTime(selectedTime)}</p>
                    <Button
                        variant="primary"
                        onClick={handleBooking}
                        disabled={bookCourtMutation.isLoading}
                    >
                        {bookCourtMutation.isLoading ? 'Бронирование...' : 'Забронировать'}
                    </Button>
                </div>
            )}

            {hasBooking && (
                <div className={styles.alreadyBooked}>
                    <p>У вас уже есть бронирование на этот корт в этот день</p>
                    <Button variant="outline" onClick={() => navigate(-1)}>
                        Назад
                    </Button>
                </div>
            )}

            {bookingLimitReached && (
                <div className={styles.bookingLimitReached}>
                    <p>Вы достигли лимита бронирований для этого корта (7 в неделю)</p>
                    <Button variant="outline" onClick={() => navigate(-1)}>
                        Назад
                    </Button>
                </div>
            )}
        </div>
    );
};

export default BookingScreen;