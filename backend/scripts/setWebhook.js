// Запускается один раз после деплоя на Render: node scripts/setWebhook.js
// Говорит Telegram, куда присылать сообщения бота
import { bot } from '../bot/bot.js';
import { env } from '../config/env.js';

if (!bot || !env.BACKEND_PUBLIC_URL || !env.WEBHOOK_SECRET) {
    console.error('Нужны переменные BOT_TOKEN, BACKEND_PUBLIC_URL и WEBHOOK_SECRET');
    process.exit(1);
}

const url = `${env.BACKEND_PUBLIC_URL.replace(/\/$/, '')}/api/telegram/webhook`;
await bot.telegram.setWebhook(url, { secret_token: env.WEBHOOK_SECRET, drop_pending_updates: true });

console.log('Webhook установлен:', url);
