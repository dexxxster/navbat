import * as bookingService from '../services/bookingService.js';
import { formatDate, formatTime } from '../utils/time.js';

// Что отдаём клиенту о записи. Мастер и клиент могут быть подгружены (populate) или только id
function publicBooking(b) {
    const masterLoaded = b.master && b.master.category !== undefined;
    const clientLoaded = b.client && b.client.name !== undefined;

    return {
        id: b._id,
        status: b.status,
        startsAt: b.startsAt,
        endsAt: b.endsAt,
        date: formatDate(b.startsAt),
        time: formatTime(b.startsAt),
        serviceTitle: b.serviceTitle,
        price: b.price,
        note: b.note,
        master: masterLoaded
            ? { id: b.master._id, name: b.master.user?.name, category: b.master.category, district: b.master.district, address: b.master.address }
            : { id: b.master },
        client: clientLoaded ? { id: b.client._id, name: b.client.name } : { id: b.client },
    };
}

function publicList(result) {
    return { ...result, items: result.items.map(publicBooking) };
}

export async function create(req, res, next) {
    try {
        const booking = await bookingService.create(req.user, req.body ?? {});
        res.status(201).json({ booking: publicBooking(booking) });
    } catch (err) {
        next(err);
    }
}

export async function listMine(req, res, next) {
    try {
        res.json(publicList(await bookingService.listMine(req.user._id, req.query)));
    } catch (err) {
        next(err);
    }
}

export async function listMaster(req, res, next) {
    try {
        res.json(publicList(await bookingService.listForMaster(req.user._id, req.query)));
    } catch (err) {
        next(err);
    }
}

export async function setStatus(req, res, next) {
    try {
        const booking = await bookingService.setStatus(req.user._id, req.params.id, req.body?.status);
        res.json({ booking: publicBooking(booking) });
    } catch (err) {
        next(err);
    }
}

export async function reschedule(req, res, next) {
    try {
        const booking = await bookingService.reschedule(req.user._id, req.params.id, req.body ?? {});
        res.json({ booking: publicBooking(booking) });
    } catch (err) {
        next(err);
    }
}

export async function cancel(req, res, next) {
    try {
        const booking = await bookingService.cancel(req.user._id, req.params.id);
        res.json({ booking: publicBooking(booking) });
    } catch (err) {
        next(err);
    }
}
