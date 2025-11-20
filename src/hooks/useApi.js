import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../api/client';

export const useApi = () => {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  // Хуки для пользователей
  const useUser = (initData, options = {}) => {
    console.debug('[CACHE] useUser hook вызван с initData:', initData);
    return useQuery(
      ['user', initData],
      () => apiClient.getUser(initData),
      {
        staleTime: 5 * 60 * 1000, // 5 минут
        cacheTime: 10 * 60 * 1000, // 10 минут
        ...options
      }
    );
  };

  const useUpdateUser = () => {
    const mutation = useMutation(
      ({ userId, updateData, initData }) => apiClient.updateUser(userId, updateData, initData),
      {
        onSuccess: (data, variables) => {
          // Инвалидируем кэш пользователя
          // We can't rely on variables.initData as it may not be passed consistently
          // Instead, we'll invalidate all user-related caches
          queryClient.invalidateQueries({ queryKey: ['user'] }); // Invalidate all user caches
          // Также инвалидируем список пользователей для партнеров
          queryClient.invalidateQueries({ queryKey: ['users'] });
        }
      }
    );
    
    return mutation;
  };

  // Хуки для мест
  const useLocations = (options = {}) => {
    return useQuery(
      ['locations'],
      () => apiClient.getLocations(),
      {
        staleTime: 60 * 60 * 1000, // 1 час
        cacheTime: 2 * 60 * 1000, // 2 часа
        ...options
      }
    );
  };

  // Хуки для кортов
  const useCourts = (options = {}) => {
    return useQuery(
      ['courts'],
      () => apiClient.getCourts(),
      {
        staleTime: 60 * 1000, // 1 час
        cacheTime: 2 * 60 * 1000, // 2 часа
        ...options
      }
    );
  };

  const useCourt = (courtId, options = {}) => {
    console.debug(`[CACHE] useCourt hook вызван для корта ${courtId}`);
    return useQuery(
      ['court', courtId],
      () => apiClient.getCourt(courtId),
      {
        staleTime: 60 * 60 * 1000, // 1 час
        cacheTime: 2 * 60 * 1000, // 2 часа
        ...options
      }
    );
  };

  // Хуки для бронирований
  const useBookings = (date, courtId, options = {}) => {
    return useQuery(
      ['bookings', date, courtId],
      () => apiClient.getBookings(date, courtId),
      {
        staleTime: 2 * 60 * 1000, // 2 минуты
        cacheTime: 5 * 60 * 1000, // 5 минут
        ...options
      }
    );
  };

  const useMyBookings = (userId, options = {}) => {
    console.debug(`[CACHE] useMyBookings hook вызван для пользователя ${userId}`);
    return useQuery(
      ['myBookings', userId],
      () => apiClient.getMyBookings(userId),
      {
        staleTime: 1 * 60 * 1000, // 1 минута
        cacheTime: 3 * 60 * 1000, // 3 минуты
        ...options
      }
    );
  };

  const useBookCourt = () => {
    const mutation = useMutation(
      ({ date, startTime, courtId, userId, initData }) => apiClient.bookCourt(date, startTime, courtId, userId, initData),
      {
        onSuccess: (data, variables) => {
          // Инвалидируем кэш бронирований
          queryClient.invalidateQueries({ queryKey: ['bookings', variables.date, variables.courtId] });
          queryClient.invalidateQueries({ queryKey: ['myBookings', variables.userId] });
          
          // Также инвалидируем все bookings кэши, поскольку другие пользователи могут видеть это бронирование
          queryClient.invalidateQueries({ queryKey: ['bookings'] });
        }
      }
    );
    
    return mutation;
  };

  const useCancelBooking = () => {
    const mutation = useMutation(
      ({ bookingId, userId, initData }) => apiClient.cancelBooking(bookingId, userId, initData),
      {
        onSuccess: (data, variables) => {
          // Инвалидируем кэш бронирований
          queryClient.invalidateQueries({ queryKey: ['bookings'] }); // Invalidating all bookings since cancellation affects availability
          queryClient.invalidateQueries({ queryKey: ['myBookings', variables.userId] });
        }
      }
    );
    
    return mutation;
  };

  // Хук для получения пользователей, ищущих партнера
  const useUsers = (options = {}) => {
    return useQuery(
      ['users'],
      () => apiClient.getUsersForPartners(),
      {
        staleTime: 60 * 1000, // 1 минута
        cacheTime: 5 * 60 * 1000, // 5 минут
        ...options
      }
    );
  };

  // Мутации для администратора
  const useCreateLocation = () => {
    const mutation = useMutation(
      ({ locationData, initData }) => apiClient.createLocation(locationData, initData),
      {
        onSuccess: (data) => {
          // Инвалидируем кэш мест
          queryClient.invalidateQueries({ queryKey: ['locations'] });
        }
      }
    );
    
    return mutation;
 };

  const useUpdateLocation = () => {
    const mutation = useMutation(
      ({ locationId, updateData, initData }) => apiClient.updateLocation(locationId, updateData, initData),
      {
        onSuccess: (data) => {
          // Инвалидируем кэш мест
          queryClient.invalidateQueries({ queryKey: ['locations'] });
        }
      }
    );
    
    return mutation;
 };

  const useCreateCourt = () => {
    const mutation = useMutation(
      ({ courtData, initData }) => apiClient.createCourt(courtData, initData),
      {
        onSuccess: (data) => {
          // Инвалидируем кэш кортов
          queryClient.invalidateQueries({ queryKey: ['courts'] });
        }
      }
    );
    
    return mutation;
  };

  const useUpdateCourt = () => {
    const mutation = useMutation(
      ({ courtId, updateData, initData }) => apiClient.updateCourt(courtId, updateData, initData),
      {
        onSuccess: (data) => {
          // Инвалидируем кэш кортов
          queryClient.invalidateQueries({ queryKey: ['courts'] });
        }
      }
    );
    
    return mutation;
  };

  return {
    // Хуки для пользователей
    useUser,
    useUpdateUser,
    useUsers,
    
    // Хуки для мест
    useLocations,
    useCreateLocation,
    useUpdateLocation,
    
    // Хуки для кортов
    useCourts,
    useCourt,
    useCreateCourt,
    useUpdateCourt,
    
    // Хуки для бронирований
    useBookings,
    useMyBookings,
    useBookCourt,
    useCancelBooking
  };
};