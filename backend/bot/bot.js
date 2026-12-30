import { Telegraf } from 'telegraf';
import { env } from '../config/env.js';

// Сам бот. Если токен не задан, бота нет (null), и все уведомления просто пропускаются
export const bot = env.BOT_TOKEN ? new Telegraf(env.BOT_TOKEN) : null;
