import { env } from '../config/env.js';
import { bot } from './bot.js';
import { registerHandlers } from './handlers.js';

let polling = false;

// Запускает бота в нужном режиме (TG_MODE)
export async function startBot() {
    if (!bot) {
        console.log('BOT_TOKEN не задан: Telegram-бот выключен');
        return;
    }
    if (env.TG_MODE === 'off') {
        console.log('TG_MODE=off: Telegram-бот выключен');
        return;
    }

    registerHandlers();

    // Меню команд в Telegram (если не получится, не страшно)
    bot.telegram
        .setMyCommands([
            { command: 'bookings', description: 'Ближайшие записи' },
            { command: 'unlink', description: 'Отключить уведомления' },
        ])
        .catch(() => {});

    if (env.TG_MODE === 'webhook') {
        // Сообщения придут на /api/telegram/webhook, сам бот ничего не опрашивает
        console.log('Telegram-бот: режим webhook');
        return;
    }

    // polling: бот сам опрашивает Telegram. launch не ждём, он работает, пока бот не остановлен
    polling = true;
    bot.launch({ dropPendingUpdates: true }, () => console.log(`Telegram-бот запущен (polling): @${bot.botInfo?.username}`)).catch(
        (err) => {
            polling = false;
            console.error('Не удалось запустить Telegram-бота:', err.message);
        }
    );
}

export function stopBot(reason) {
    if (!bot || !polling) return;
    try {
        bot.stop(reason);
    } catch {
        // бот уже остановлен
    }
    polling = false;
}
