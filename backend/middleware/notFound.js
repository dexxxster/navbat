import { httpError } from '../utils/httpError.js';

// Срабатывает, если ни один маршрут не подошёл
export function notFound(req, res, next) {
    next(httpError(404, `Маршрут ${req.method} ${req.originalUrl} не найден`));
}
