import Booking from '../models/Booking.js';
import Master from '../models/Master.js';
import User from '../models/User.js';
import { setStatus, withDetails } from '../services/bookingService.js';
import { linkAccount, unlinkChat } from '../services/telegramService.js';
import { httpError } from '../utils/httpError.js';
import { formatDate, formatTime } from '../utils/time.js';
import { bot } from './bot.js';

// Ближайшие активные записи пользователя (для команды /bookings)
async function listUpcoming(user) {
    let filter;

    if (user.role === 'master') {
        const master = await Master.findOne({ user: user._id });
        if (!master) return [];
        filter = { master: master._id };
    } else {
        filter = { client: user._id };
    }

    return withDetails(
        Booking.find({ ...filter, active: true, startsAt: { $gte: new Date() } }).sort({ startsAt: 1 }).limit(5)
    );
}

export function registerHandlers() {
    // /start — сюда же приходит ссылка привязки: t.me/бот?start=КОД
    bot.start(async (ctx) => {
        if (ctx.payload) {
            const user = await linkAccount(ctx.payload.trim(), ctx.from.id);
            if (!user) {
                return ctx.reply('Ссылка недействительна или устарела. Создайте новую на сайте: Профиль → «Подключить Telegram».');
            }
            return ctx.reply(
                `✅ Готово, ${user.name}! Теперь вы будете получать уведомления о записях.\n\n` +
                    `/bookings — ближайшие записи\n/unlink — отключить уведомления`
            );
        }

        const user = await User.findOne({ telegramChatId: ctx.from.id });
        if (user) return ctx.reply(`Вы подключены как ${user.name}.\n\n/bookings — ближайшие записи`);

        return ctx.reply(
            'Привет! Я бот Navbat: напоминаю о записях к мастерам.\n\n' +
                'Чтобы подключить аккаунт, откройте сайт, зайдите в профиль, нажмите «Подключить Telegram» и перейдите по ссылке.'
        );
    });

    bot.command('bookings', async (ctx) => {
        const user = await User.findOne({ telegramChatId: ctx.from.id });
        if (!user) return ctx.reply('Сначала подключите аккаунт на сайте.');

        const items = await listUpcoming(user);
        if (!items.length) return ctx.reply('Ближайших записей нет.');

        const lines = items.map((b) => {
            const other = user.role === 'master' ? b.client?.name : b.master?.user?.name;
            return `📅 ${formatDate(b.startsAt)} ${formatTime(b.startsAt)} — ${b.serviceTitle} (${other})`;
        });
        return ctx.reply('Ближайшие записи:\n\n' + lines.join('\n'));
    });

    bot.command('unlink', async (ctx) => {
        await unlinkChat(ctx.from.id);
        return ctx.reply('Уведомления отключены. Подключить снова можно на сайте.');
    });

    // Кнопки под сообщением мастеру: bk:c:ID — подтвердить, bk:x:ID — отменить
    bot.action(/^bk:([cx]):([a-f0-9]{24})$/, async (ctx) => {
        const status = ctx.match[1] === 'c' ? 'confirmed' : 'cancelled';

        try {
            const user = await User.findOne({ telegramChatId: ctx.from.id });
            if (!user) throw httpError(403, 'Аккаунт не привязан');

            // Те же правила, что и на сайте: чужую запись или неверный статус бот не пропустит
            await setStatus(user._id, ctx.match[2], status);

            await ctx.answerCbQuery(status === 'confirmed' ? 'Запись подтверждена' : 'Запись отменена');
            const text = ctx.callbackQuery.message?.text || '';
            await ctx.editMessageText(`${text}\n\n${status === 'confirmed' ? '✅ Подтверждено' : '❌ Отменено'}`);
        } catch (err) {
            await ctx.answerCbQuery(err.status ? err.message : 'Не удалось выполнить действие', { show_alert: true });
        }
    });

    // Любой другой текст
    bot.on('text', (ctx) => ctx.reply('Я понимаю команды /start, /bookings и /unlink.'));

    bot.catch((err) => console.log('Ошибка бота:', err.message));
}
