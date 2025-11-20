import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { initData, loginType } = req.body;

  if (!initData) {
    return res.status(400).json({ error: 'Init data is required' });
  }

  try {
    // Получаем переменные окружения
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const botToken = process.env.TELEGRAM_BOT_TOKEN;

    if (!supabaseUrl || !supabaseServiceRoleKey || !botToken) {
      return res.status(500).json({ error: 'Server configuration error' });
    }

    // Логируем попытку аутентификации
    console.log('Telegram auth attempt:', {
      loginType: loginType || 'unknown',
      timestamp: new Date().toISOString()
    });

    // Создаем клиент Supabase с сервисной ролью
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

    // Валидируем initData на сервере
    const response = await supabase.rpc('validate_telegram_user', { init_data: initData });

    if (response.error) {
      console.error('Telegram auth validation failed:', response.error);
      return res.status(401).json({ error: response.error.message });
    }

    let user = response.data;

    // Если пользователь заходит через WebApp, обновляем его данные
    if (loginType === 'webApp') {
      const params = new URLSearchParams(initData);
      const userData = JSON.parse(decodeURIComponent(params.get('user') || '{}'));
      
      if (userData && userData.id) {
        const updateData = {};
        
        if (userData.first_name && userData.first_name !== user.first_name) {
          updateData.first_name = userData.first_name;
        }
        if (userData.last_name && userData.last_name !== user.last_name) {
          updateData.last_name = userData.last_name;
        }
        if (userData.username && userData.username !== user.username) {
          updateData.username = userData.username;
        }
        if (userData.photo_url && userData.photo_url !== user.avatar_url) {
          updateData.avatar_url = userData.photo_url;
        }
        
        // Обновляем данные пользователя, если есть изменения
        if (Object.keys(updateData).length > 0) {
          const updateResponse = await supabase
            .from('users')
            .update({ ...updateData, updated_at: new Date().toISOString() })
            .eq('id', userData.id)
            .select()
            .single();

          if (updateResponse.error) {
            console.error('Error updating user data:', updateResponse.error);
          } else {
            user = updateResponse.data;
            console.log('User data updated for WebApp user:', userData.id);
          }
        }
      }
    } else if (loginType === 'browser') {
      // Для браузерных пользователей, если это первый вход, создаем запись
      const params = new URLSearchParams(initData);
      const userData = JSON.parse(decodeURIComponent(params.get('user') || '{}'));
      
      if (userData && userData.id) {
        // Проверяем, существует ли пользователь
        const { data: existingUser, error: userError } = await supabase
          .from('users')
          .select('*')
          .eq('id', userData.id)
          .single();

        if (userError && userError.code === 'PGRST116') {
          // Пользователь не существует, создаем новую запись
          const newUser = {
            id: userData.id.toString(),
            username: userData.username || null,
            first_name: userData.first_name,
            last_name: userData.last_name || null,
            avatar_url: userData.photo_url || null
          };

          const insertResponse = await supabase
            .from('users')
            .insert([newUser])
            .select()
            .single();

          if (insertResponse.error) {
            console.error('Error creating user:', insertResponse.error);
          } else {
            user = insertResponse.data;
            console.log('New user created for browser login:', userData.id);
          }
        }
      }
    }

    // Возвращаем данные пользователя
    res.status(200).json({
      ok: true,
      user
    });
  } catch (error) {
    console.error('Telegram auth error:', error);
    res.status(500).json({ error: error.message });
  }
}

export const config = {
  api: {
    bodyParser: true,
 },
};