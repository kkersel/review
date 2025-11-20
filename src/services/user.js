import { apiClient } from '../api/client';

const userService = {
 // Получить пользователей, ищущих партнера
 async getPartners() {
    const cacheKey = 'partners';
    const cached = apiClient.getCache(cacheKey);
    
    if (cached) {
      console.debug('[CACHE] Возвращаем партнеров из кэша');
      return { ok: true, users: cached };
    }

    console.debug('[CACHE] Запрашиваем партнеров из API');
    try {
      const response = await apiClient.supabase
        .from('users')
        .select('*')
        .is('ntrp_level', 'not_null') // Только пользователи с указанным уровнем NTRP
        .eq('is_searching_partner', true) // Только ищущие партнера
        .order('ntrp_level');

      if (response.error) {
        throw new Error(response.error.message);
      }

      apiClient.setCache(cacheKey, response.data);
      console.debug('[CACHE] Партнеры сохранены в кэш');
      return { ok: true, users: response.data };
    } catch (error) {
      console.error('Error getting partners:', error);
      return { ok: false, error: error.message };
    }
  },

  // Проверить, является ли пользователь администратором
  async isAdmin(user) {
    if (!user) return false;
    // Проверяем через API клиента, чтобы использовать единый способ проверки
    return await apiClient.isAdmin(user.id);
  },

  // Получить профиль пользователя
 async getProfile(userId) {
    try {
      const response = await apiClient.supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (response.error) {
        throw new Error(response.error.message);
      }

      return { ok: true, user: response.data };
    } catch (error) {
      console.error('Error getting user profile:', error);
      return { ok: false, error: error.message };
    }
  }
};

export default userService;