import * as masterService from '../services/masterService.js';
import * as slotService from '../services/slotService.js';

function publicProfile(master) {
    if (!master) return null;
    return {
        id: master._id,
        category: master.category,
        district: master.district,
        address: master.address,
        bio: master.bio,
        workDays: master.workDays,
        startTime: master.startTime,
        endTime: master.endTime,
    };
}

export async function catalog(req, res, next) {
    try {
        res.json(await masterService.getCatalog(req.query));
    } catch (err) {
        next(err);
    }
}

export async function getOne(req, res, next) {
    try {
        res.json({ master: await masterService.getMasterById(req.params.id) });
    } catch (err) {
        next(err);
    }
}

// Свободное время мастера на день: GET /api/masters/:id/slots?serviceId=...&date=2026-12-30
export async function slots(req, res, next) {
    try {
        const { serviceId, date } = req.query;
        const free = await slotService.getSlotsForDate(req.params.id, serviceId, date);
        res.json({ date, slots: free.map((s) => ({ time: s.time, startsAt: s.startsAt })) });
    } catch (err) {
        next(err);
    }
}

export async function getMine(req, res, next) {
    try {
        const master = await masterService.getMyProfile(req.user._id);
        res.json({ master: publicProfile(master) });
    } catch (err) {
        next(err);
    }
}

export async function saveMine(req, res, next) {
    try {
        const master = await masterService.saveMyProfile(req.user._id, req.body ?? {});
        res.json({ master: publicProfile(master) });
    } catch (err) {
        next(err);
    }
}
