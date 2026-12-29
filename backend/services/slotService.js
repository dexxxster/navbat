import Master from '../models/Master.js';
import Service from '../models/Service.js';
import Booking from '../models/Booking.js';
import { httpError } from '../utils/httpError.js';
import { addDays, dayOfWeek, fromMinutes, isValidDate, toMinutes, toUtc, todayString } from '../utils/time.js';

const STEP_MIN = 30; // шаг сетки времени
const MAX_DAYS_AHEAD = 60; // дальше двух месяцев записаться нельзя

// Находит мастера и услугу и проверяет, что услуга принадлежит именно этому мастеру
export async function loadMasterAndService(masterId, serviceId) {
    const master = await Master.findById(masterId);
    if (!master) throw httpError(404, 'Мастер не найден');

    const service = await Service.findById(serviceId);
    if (!service || !service.active || String(service.master) !== String(master._id)) {
        throw httpError(404, 'Услуга не найдена');
    }

    return { master, service };
}

function checkDate(dateStr) {
    if (!isValidDate(dateStr)) throw httpError(400, 'Укажите дату в формате ГГГГ-ММ-ДД');
    if (dateStr > addDays(todayString(), MAX_DAYS_AHEAD)) {
        throw httpError(400, `Записаться можно не дальше чем на ${MAX_DAYS_AHEAD} дней вперёд`);
    }
}

// Свободное время мастера на день для выбранной услуги.
// excludeBookingId нужен при переносе: старая запись не должна занимать место сама у себя
export async function getFreeSlots(master, service, dateStr, excludeBookingId) {
    checkDate(dateStr);

    // Прошедшие дни и нерабочие дни: свободных слотов нет
    if (dateStr < todayString()) return [];
    if (!master.workDays.includes(dayOfWeek(dateStr))) return [];

    // Активные записи мастера на этот день
    const dayStart = toUtc(dateStr, '00:00');
    const dayEnd = toUtc(addDays(dateStr, 1), '00:00');
    const booked = await Booking.find({
        master: master._id,
        active: true,
        startsAt: { $gte: dayStart, $lt: dayEnd },
    });
    const busy = booked.filter((b) => String(b._id) !== String(excludeBookingId));

    const slots = [];
    const now = Date.now();
    const workStart = toMinutes(master.startTime);
    const workEnd = toMinutes(master.endTime);

    // Идём по рабочему времени с шагом 30 минут, пока услуга помещается до конца рабочего дня
    for (let t = workStart; t + service.durationMin <= workEnd; t += STEP_MIN) {
        const time = fromMinutes(t);
        const startsAt = toUtc(dateStr, time);
        const endsAt = new Date(startsAt.getTime() + service.durationMin * 60 * 1000);

        // Время, которое уже прошло, не предлагаем
        if (startsAt.getTime() <= now) continue;

        // Два отрезка времени пересекаются, если один начинается раньше конца другого и заканчивается позже его начала
        const overlaps = busy.some((b) => b.startsAt < endsAt && b.endsAt > startsAt);
        if (!overlaps) slots.push({ time, startsAt, endsAt });
    }

    return slots;
}

// Для маршрута GET /masters/:id/slots
export async function getSlotsForDate(masterId, serviceId, dateStr) {
    if (!serviceId) throw httpError(400, 'Укажите услугу (serviceId)');
    const { master, service } = await loadMasterAndService(masterId, serviceId);
    return getFreeSlots(master, service, dateStr);
}
