import Booking from '../models/Booking.js';
import Master from '../models/Master.js';
import { httpError } from '../utils/httpError.js';
import { getPaging } from '../utils/paging.js';
import { isValidDate, toUtc, addDays, todayString } from '../utils/time.js';
import { getFreeSlots, loadMasterAndService } from './slotService.js';
import { notifyClientStatus, notifyMasterCancelled, notifyMasterNewBooking, notifyMasterRescheduled } from './telegramService.js';

const ACTIVE_STATUSES = ['pending', 'confirmed'];

// Что мастер может сделать с записью: из какого статуса в какой
const MASTER_TRANSITIONS = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['done', 'cancelled'],
};

// Данные мастера и клиента подтягиваем одним запросом (populate)
export function withDetails(query) {
    return query
        .populate({ path: 'master', select: 'category district address user', populate: { path: 'user', select: 'name' } })
        .populate('client', 'name');
}

// Сохраняет запись. Если два клиента нажали одновременно, уникальный индекс пропустит только одного
async function saveBooking(booking) {
    try {
        await booking.save();
    } catch (err) {
        if (err.code === 11000) throw httpError(409, 'Это время только что заняли. Выберите другое');
        throw err;
    }
}

async function getMyMaster(userId) {
    const master = await Master.findOne({ user: userId });
    if (!master) throw httpError(400, 'Сначала заполните профиль мастера');
    return master;
}

// Запись клиента: должна быть его, активной и ещё не начавшейся
async function findClientBooking(userId, bookingId) {
    const booking = await Booking.findById(bookingId);
    if (!booking) throw httpError(404, 'Запись не найдена');
    if (String(booking.client) !== String(userId)) throw httpError(403, 'Это не ваша запись');

    if (!booking.active || !ACTIVE_STATUSES.includes(booking.status)) {
        throw httpError(400, 'Эту запись уже нельзя изменить');
    }
    if (booking.startsAt <= new Date()) throw httpError(400, 'Запись уже началась или прошла');

    return booking;
}

export async function create(client, { masterId, serviceId, date, time, note }) {
    if (!masterId || !serviceId || !date || !time) {
        throw httpError(400, 'Укажите мастера, услугу, дату и время');
    }

    const { master, service } = await loadMasterAndService(masterId, serviceId);

    // Время клиента не берём на веру: заново считаем свободные слоты и ищем в них выбранное
    const slots = await getFreeSlots(master, service, date);
    const slot = slots.find((s) => s.time === time);
    if (!slot) throw httpError(409, 'Это время недоступно. Выберите другое');

    const booking = new Booking({
        client: client._id,
        master: master._id,
        service: service._id,
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
        serviceTitle: service.title,
        price: service.price,
        note,
    });
    await saveBooking(booking);

    notifyMasterNewBooking(booking); // не ждём: уведомление не должно задерживать ответ
    return booking;
}

export async function listMine(userId, query) {
    const { page, limit, skip } = getPaging(query);

    const filter = { client: userId };
    if (query.status) filter.status = String(query.status);

    const [items, total] = await Promise.all([
        withDetails(Booking.find(filter).sort({ startsAt: -1 }).skip(skip).limit(limit)),
        Booking.countDocuments(filter),
    ]);

    return { items, page, limit, total, totalPages: Math.ceil(total / limit) };
}

export async function listForMaster(userId, query) {
    const master = await getMyMaster(userId);
    const { page, limit, skip } = getPaging(query);

    const filter = { master: master._id };
    if (query.status) filter.status = String(query.status);

    if (query.date) {
        // Расписание на конкретный день
        if (!isValidDate(query.date)) throw httpError(400, 'Укажите дату в формате ГГГГ-ММ-ДД');
        filter.startsAt = { $gte: toUtc(query.date, '00:00'), $lt: toUtc(addDays(query.date, 1), '00:00') };
    } else {
        // Без даты показываем всё, начиная с сегодняшнего дня
        filter.startsAt = { $gte: toUtc(todayString(), '00:00') };
    }

    const [items, total] = await Promise.all([
        withDetails(Booking.find(filter).sort({ startsAt: 1 }).skip(skip).limit(limit)),
        Booking.countDocuments(filter),
    ]);

    return { items, page, limit, total, totalPages: Math.ceil(total / limit) };
}

// Клиент отменяет свою запись
export async function cancel(userId, bookingId) {
    const booking = await findClientBooking(userId, bookingId);

    booking.status = 'cancelled';
    booking.active = false; // время освобождается
    await booking.save();

    notifyMasterCancelled(booking);
    return booking;
}

// Клиент переносит запись на другое время
export async function reschedule(userId, bookingId, { date, time }) {
    const booking = await findClientBooking(userId, bookingId);
    if (!date || !time) throw httpError(400, 'Укажите новую дату и время');

    const { master, service } = await loadMasterAndService(booking.master, booking.service);

    // Свою же запись при проверке пропускаем, иначе её нельзя сдвинуть на соседнее время
    const slots = await getFreeSlots(master, service, date, booking._id);
    const slot = slots.find((s) => s.time === time);
    if (!slot) throw httpError(409, 'Это время недоступно. Выберите другое');

    booking.startsAt = slot.startsAt;
    booking.endsAt = slot.endsAt;
    booking.status = 'pending'; // мастер должен подтвердить новое время
    booking.reminder24Sent = false;
    booking.reminder2Sent = false;
    await saveBooking(booking);

    notifyMasterRescheduled(booking);
    return booking;
}

// Мастер подтверждает, завершает или отменяет запись
export async function setStatus(userId, bookingId, newStatus) {
    const master = await getMyMaster(userId);

    const booking = await Booking.findById(bookingId);
    if (!booking) throw httpError(404, 'Запись не найдена');
    if (String(booking.master) !== String(master._id)) throw httpError(403, 'Это не ваша запись');

    const status = String(newStatus);
    const allowed = MASTER_TRANSITIONS[booking.status] || [];
    if (!allowed.includes(status)) {
        throw httpError(400, `Нельзя перевести запись из статуса «${booking.status}» в «${status}»`);
    }
    if (status === 'done' && booking.startsAt > new Date()) {
        throw httpError(400, 'Запись ещё не началась');
    }

    booking.status = status;
    if (status === 'cancelled') booking.active = false;
    await booking.save();

    // Клиенту сообщаем о подтверждении и об отмене
    if (status === 'confirmed' || status === 'cancelled') notifyClientStatus(booking);
    return booking;
}
