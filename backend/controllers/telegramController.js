import { bot } from '../bot/bot.js';
import { env } from '../config/env.js';
import * as telegramService from '../services/telegramService.js';

// Ссылка для привязки Telegram к аккаунту
export async function linkCode(req, res, next) {
    try {
        res.json(await telegramService.createLinkCode(req.user._id));
    } catch (err) {
        next(err);
    }
}

export function status(req, res) {
    res.json({ linked: Boolean(req.user.telegramChatId), botUsername: env.BOT_USERNAME || null });
}

export async function unlink(req, res, next) {
    try {
        await telegramService.unlinkUser(req.user._id);
        res.json({ message: 'Telegram отключён' });
    } catch (err) {
        next(err);
    }
}

// Сюда Telegram присылает сообщения, когда бот работает в режиме webhook
export async function webhook(req, res) {
    // Секрет приходит в заголовке: мы сами задаём его при установке webhook
    if (!env.WEBHOOK_SECRET || req.get('x-telegram-bot-api-secret-token') !== env.WEBHOOK_SECRET) {
        return res.sendStatus(403);
    }
    if (!bot) return res.sendStatus(503);

    try {
        await bot.handleUpdate(req.body);
    } catch (err) {
        console.log('Webhook:', err.message);
    }

    // Всегда отвечаем 200, иначе Telegram будет присылать то же сообщение снова и снова
    res.sendStatus(200);
}
