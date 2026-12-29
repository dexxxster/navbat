import Master from '../models/Master.js';
import Service from '../models/Service.js';
import User from '../models/User.js';
import { httpError } from '../utils/httpError.js';
import { escapeRegex } from '../utils/escapeRegex.js';

// Поля профиля, которые мастер может менять сам
const PROFILE_FIELDS = ['category', 'district', 'address', 'bio', 'workDays', 'startTime', 'endTime'];

function isNumber(value) {
    return value !== undefined && value !== '' && !Number.isNaN(Number(value));
}

// Каталог мастеров: поиск, фильтры и страницы одним запросом (aggregation pipeline)
export async function getCatalog(query) {
    const page = Math.max(parseInt(query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(query.limit) || 9, 1), 50);
    const skip = (page - 1) * limit;

    // Собираем условия фильтра только из тех параметров, которые пришли
    const filters = {};

    if (query.category) filters.category = String(query.category);

    if (query.district) {
        filters.district = { $regex: escapeRegex(query.district), $options: 'i' };
    }

    // Цена: показываем мастеров, у которых есть услуга в нужном диапазоне
    const price = {};
    if (isNumber(query.minPrice)) price.$gte = Number(query.minPrice);
    if (isNumber(query.maxPrice)) price.$lte = Number(query.maxPrice);
    if (Object.keys(price).length) filters.services = { $elemMatch: { price } };

    // Поиск: по имени мастера или по названию услуги
    if (query.search) {
        const regex = { $regex: escapeRegex(query.search), $options: 'i' };
        filters.$or = [{ 'owner.name': regex }, { 'services.title': regex }];
    }

    const pipeline = [
        // 1. Присоединяем пользователя (имя мастера)
        { $lookup: { from: User.collection.name, localField: 'user', foreignField: '_id', as: 'owner' } },
        { $unwind: '$owner' },
        // 2. Заблокированных не показываем
        { $match: { 'owner.blocked': { $ne: true } } },
        // 3. Присоединяем услуги и оставляем только активные
        { $lookup: { from: Service.collection.name, localField: '_id', foreignField: 'master', as: 'services' } },
        { $addFields: { services: { $filter: { input: '$services', as: 's', cond: { $eq: ['$$s.active', true] } } } } },
        // 4. Мастер без услуг клиенту не нужен
        { $match: { 'services.0': { $exists: true } } },
        // 5. Применяем фильтры и поиск
        { $match: filters },
        // 6. Оставляем только то, что отдаём на сайт
        {
            $project: {
                _id: 0,
                id: '$_id',
                name: '$owner.name',
                category: 1,
                district: 1,
                address: 1,
                bio: 1,
                createdAt: 1,
                minPrice: { $min: '$services.price' },
                services: {
                    $map: {
                        input: '$services',
                        as: 's',
                        in: { id: '$$s._id', title: '$$s.title', price: '$$s.price', durationMin: '$$s.durationMin' },
                    },
                },
            },
        },
        { $sort: { createdAt: -1, id: 1 } },
        // 7. Страница данных и общее количество за один проход
        { $facet: { items: [{ $skip: skip }, { $limit: limit }], total: [{ $count: 'count' }] } },
    ];

    const [result] = await Master.aggregate(pipeline);
    const total = result.total[0]?.count || 0;

    return { items: result.items, page, limit, total, totalPages: Math.ceil(total / limit) };
}

// Профиль мастера со всеми активными услугами
export async function getMasterById(id) {
    const master = await Master.findById(id);
    if (!master) throw httpError(404, 'Мастер не найден');

    const user = await User.findById(master.user);
    if (!user || user.blocked) throw httpError(404, 'Мастер не найден');

    const services = await Service.find({ master: master._id, active: true }).sort({ price: 1 });

    return {
        id: master._id,
        name: user.name,
        category: master.category,
        district: master.district,
        address: master.address,
        bio: master.bio,
        workDays: master.workDays,
        startTime: master.startTime,
        endTime: master.endTime,
        services: services.map((s) => ({ id: s._id, title: s.title, price: s.price, durationMin: s.durationMin })),
    };
}

export async function getMyProfile(userId) {
    return Master.findOne({ user: userId });
}

// Создаёт профиль мастера или обновляет существующий
export async function saveMyProfile(userId, data) {
    let master = await Master.findOne({ user: userId });
    if (!master) master = new Master({ user: userId });

    for (const field of PROFILE_FIELDS) {
        if (data[field] !== undefined) master[field] = data[field];
    }

    if (master.startTime >= master.endTime) {
        throw httpError(400, 'Конец работы должен быть позже начала');
    }

    await master.save();
    return master;
}
