import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { initData, userAgent } = req.body;

  try {
    // Проверяем, является ли запрос от Telegram WebApp
    const isWebApp = req.headers['x-telegram-webapp'] || 
                    (userAgent && userAgent.includes('Telegram'));
    
    // Также проверяем наличие Telegram WebApp в initData
    const hasTgWebApp = initData && (
      initData.includes('tgWebAppVersion') || 
      initData.includes('tgWebAppPlatform') || 
      initData.includes('tgWebAppData')
    );

    // Определяем тип входа
    const loginType = isWebApp || hasTgWebApp ? 'webApp' : 'browser';

    // Логируем тип входа
    console.log(`User login type: ${loginType}`, {
      userAgent: userAgent,
      isWebApp: isWebApp,
      hasTgWebApp: hasTgWebApp,
      timestamp: new Date().toISOString()
    });

    res.status(200).json({ 
      loginType,
      isWebApp: isWebApp || hasTgWebApp
    });
 } catch (error) {
    console.error('Login type check error:', error);
    res.status(500).json({ error: error.message });
  }
}

export const config = {
  api: {
    bodyParser: true,
  },
};