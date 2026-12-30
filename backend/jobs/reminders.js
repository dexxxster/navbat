import Booking from '../models/Booking.js';
import { bot } from '../bot/bot.js';
import { sendReminder } from '../services/telegramService.js';

const HOUR = 60 * 60 * 1000;

// Один флаг ставим ДО отправки и одним атомарным запросом: так напоминание не уйдёт дважды
async function remindOnce(booking, flag, label) {
    const result = await Booking.updateOne({ _id: booking._id, [flag]: false }, { $set: { [flag]: true } });
    if (result.modifiedCount === 1) await sendReminder(booking, label);
}

// Ищет подтверждённые записи, о которых пора напомнить
export async function sendDueReminders() {
    const now = Date.now();

    // За 24 часа: до начала осталось от 2 до 24 часов
    const day = await Booking.find({
        status: 'confirmed',
        active: true,
        reminder24Sent: false,
        startsAt: { $gt: new Date(now + 2 * HOUR), $lte: new Date(now + 24 * HOUR) },
    });
    for (const booking of day) await remindOnce(booking, 'reminder24Sent', '24 часа');

    // За 2 часа: до начала осталось меньше двух часов
    const soon = await Booking.find({
        status: 'confirmed',
        active: true,
        reminder2Sent: false,
        startsAt: { $gt: new Date(now), $lte: new Date(now + 2 * HOUR) },
    });
    for (const booking of soon) await remindOnce(booking, 'reminder2Sent', '2 часа');
}

// Проверяем раз в минуту
export function startReminders() {
    if (!bot) return;

    setInterval(() => {
        sendDueReminders().catch((err) => console.log('Напоминания:', err.message));
    }, 60 * 1000);

    console.log('Напоминания о записях включены');
}
