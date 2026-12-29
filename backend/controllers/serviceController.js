import * as serviceService from '../services/serviceService.js';

function publicService(service) {
    return { id: service._id, title: service.title, price: service.price, durationMin: service.durationMin };
}

export async function list(req, res, next) {
    try {
        const services = await serviceService.listMine(req.user._id);
        res.json({ services: services.map(publicService) });
    } catch (err) {
        next(err);
    }
}

export async function create(req, res, next) {
    try {
        const service = await serviceService.create(req.user._id, req.body ?? {});
        res.status(201).json({ service: publicService(service) });
    } catch (err) {
        next(err);
    }
}

export async function update(req, res, next) {
    try {
        const service = await serviceService.update(req.user._id, req.params.id, req.body ?? {});
        res.json({ service: publicService(service) });
    } catch (err) {
        next(err);
    }
}

export async function remove(req, res, next) {
    try {
        await serviceService.remove(req.user._id, req.params.id);
        res.json({ message: 'Услуга удалена' });
    } catch (err) {
        next(err);
    }
}
