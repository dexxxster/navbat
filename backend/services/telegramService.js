import crypto from 'crypto';
import { Markup } from 'telegraf';
import { bot } from '../bot/bot.js';
import { env } from '../config/env.js';
import Master from '../models/Master.js';
import User from '../models/User.js';
import { httpError } from '../utils/httpError.js';
import { formatDate, formatTime } from '../utils/time.js';

const CODE_TTL_MIN = 15;

// ---------- Привязка аккаунта ----------

// Создаёт одноразовый код и ссылку на бота: t.me/бот?start=КОД
export async function createLinkCode(userId) {
    if (!env.BOT_USERNAME) throw httpError(503, 'Telegram-бот пока не настроен');

    const code = crypto.randomBytes(6).toString('hex');
    const expires = new Date(Date.now() + CODE_TTL_MIN * 60 * 1000);
    await User.updateOne({ _id: userId }, { $set: { telegramCode: code, telegramCodeExpires: expires } });

    return { code, link: `https://t.me/${env.BOT_USERNAME}?start=${code}`, expiresInMin: CODE_TTL_MIN };
}

// Бот получил /start КОД: ищем пользователя с таким кодом и запоминаем его чат
export async function linkAccount(code, chatId) {
    if (!code) return null;

    const user = await User.findOne({ telegramCode: String(code), telegramCodeExpires: { $gt: new Date() } });
    if (!user) return null;

    // Один Telegram привязываем только к одному аккаунту
    await User.updateMany({ telegramChatId: chatId }, { $set: { telegramChatId: null } });
    await User.updateOne(
        { _id: user._id },
        { $set: { telegramChatId: chatId, telegramCode: null, telegramCodeExpires: null } }
    );

    return user;
}

export async function unlinkUser(userId) {
    await User.updateOne({ _id: userId }, { $set: { telegramChatId: null } });
}

export async function unlinkChat(chatId) {
    await User.updateMany({ telegramChatId: chatId }, { $set: { telegramChatId: null } });
}

// ---------- Отправка сообщений ----------

async function send(chatId, text, extra) {
    if (!bot || !chatId) return;
    await bot.telegram.sendMessage(chatId, text, extra);
}

// Уведомления не должны ломать запись: любая ошибка Telegram только пишется в консоль
function safe(fn) {
    return async (...args) => {
        try {
            await fn(...args);
        } catch (err) {
            console.log('Telegram:', err.message);
        }
    };
}

function money(value) {
    return Number(value).toLocaleString('ru-RU');
}

// Мастер, его пользователь и клиент для сообщения
async function loadParties(booking) {
    const master = await Master.findById(booking.master);
    const masterUser = master ? await User.findById(master.user) : null;
    const clientUser = await User.findById(booking.client);
    return { master, masterUser, clientUser };
}

function whenText(booking) {
    return `📅 ${formatDate(booking.startsAt)} в ${formatTime(booking.startsAt)}`;
}

const masterButtons = (bookingId) =>
    Markup.inlineKeyboard([
        [
            Markup.button.callback('✅ Подтвердить', `bk:c:${bookingId}`),
            Markup.button.callback('❌ Отменить', `bk:x:${bookingId}`),
        ],
    ]);

// ---------- Уведомления мастеру ----------

export const notifyMasterNewBooking = safe(async (booking) => {
    const { masterUser, clientUser } = await loadParties(booking);
    if (!masterUser?.telegramChatId) return;

    let text =
        `🆕 Новая запись\n` +
        `👤 Клиент: ${clientUser?.name}\n` +
        `💼 ${booking.serviceTitle}, ${money(booking.price)} сум\n` +
        whenText(booking);
    if (booking.note) text += `\n📝 ${booking.note}`;

    await send(masterUser.telegramChatId, text, masterButtons(booking._id));
});

export const notifyMasterRescheduled = safe(async (booking) => {
    const { masterUser, clientUser } = await loadParties(booking);
    if (!masterUser?.telegramChatId) return;

    const text =
        `🔄 Клиент перенёс запись, нужно подтвердить новое время\n` +
        `👤 Клиент: ${clientUser?.name}\n` +
        `💼 ${booking.serviceTitle}\n` +
        whenText(booking);

    await send(masterUser.telegramChatId, text, masterButtons(booking._id));
});

export const notifyMasterCancelled = safe(async (booking) => {
    const { masterUser, clientUser } = await loadParties(booking);
    if (!masterUser?.telegramChatId) return;

    const text = `❌ Клиент отменил запись\n👤 ${clientUser?.name}\n💼 ${booking.serviceTitle}\n${whenText(booking)}`;
    await send(masterUser.telegramChatId, text);
});

// ---------- Уведомления клиенту ----------

export const notifyClientStatus = safe(async (booking) => {
    const { masterUser, clientUser } = await loadParties(booking);
    if (!clientUser?.telegramChatId) return;

    const title = booking.status === 'confirmed' ? '✅ Мастер подтвердил запись' : '❌ Мастер отменил запись';
    const text = `${title}\n💈 Мастер: ${masterUser?.name}\n💼 ${booking.serviceTitle}\n${whenText(booking)}`;

    await send(clientUser.telegramChatId, text);
});

// Напоминание клиенту: label — «24 часа» или «2 часа»
export const sendReminder = safe(async (booking, label) => {
    const { master, masterUser, clientUser } = await loadParties(booking);
    if (!clientUser?.telegramChatId) return;

    const place = [master?.district, master?.address].filter(Boolean).join(', ');
    let text =
        `⏰ Напоминание: запись через ${label}\n` +
        `💈 Мастер: ${masterUser?.name}\n` +
        `💼 ${booking.serviceTitle}\n` +
        whenText(booking);
    if (place) text += `\n📍 ${place}`;

    await send(clientUser.telegramChatId, text);
});
