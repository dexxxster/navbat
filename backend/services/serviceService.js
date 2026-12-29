import Master from '../models/Master.js';
import Service from '../models/Service.js';
import { httpError } from '../utils/httpError.js';

// Профиль мастера нужен, чтобы добавлять услуги
async function getMyMaster(userId) {
    const master = await Master.findOne({ user: userId });
    if (!master) throw httpError(400, 'Сначала заполните профиль мастера');
    return master;
}

// Находит услугу и проверяет, что она принадлежит этому мастеру
async function findOwned(userId, serviceId) {
    const master = await getMyMaster(userId);
    const service = await Service.findById(serviceId);

    if (!service || !service.active) throw httpError(404, 'Услуга не найдена');
    if (String(service.master) !== String(master._id)) throw httpError(403, 'Это не ваша услуга');

    return service;
}

export async function listMine(userId) {
    const master = await getMyMaster(userId);
    return Service.find({ master: master._id, active: true }).sort({ createdAt: 1 });
}

export async function create(userId, data) {
    const master = await getMyMaster(userId);
    const service = new Service({
        master: master._id,
        title: data.title,
        price: data.price,
        durationMin: data.durationMin,
    });
    await service.save();
    return service;
}

export async function update(userId, serviceId, data) {
    const service = await findOwned(userId, serviceId);

    for (const field of ['title', 'price', 'durationMin']) {
        if (data[field] !== undefined) service[field] = data[field];
    }

    await service.save();
    return service;
}

// «Удаление»: услуга скрывается, но остаётся в базе для старых записей
export async function remove(userId, serviceId) {
    const service = await findOwned(userId, serviceId);
    service.active = false;
    await service.save();
}
