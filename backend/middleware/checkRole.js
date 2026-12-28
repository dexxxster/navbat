import { httpError } from '../utils/httpError.js';

// Вопрос «что тебе можно?». Работает только после auth.
// Пример: router.get('/users', auth, checkRole('admin'), controller.list)
export function checkRole(...roles) {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return next(httpError(403, 'Нет доступа'));
        }
        next();
    };
}
