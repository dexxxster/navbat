import User from '../models/User.js';
import { httpError } from '../utils/httpError.js';
import { COOKIE_NAME, verifyToken } from '../utils/jwt.js';

// Вопрос «кто ты?»: проверяет токен из cookie и кладёт пользователя в req.user
export async function auth(req, res, next) {
    try {
        const token = req.cookies[COOKIE_NAME];
        if (!token) throw httpError(401, 'Нужно войти в аккаунт');

        let payload;
        try {
            payload = verifyToken(token);
        } catch {
            throw httpError(401, 'Токен неверный или просрочен');
        }

        const user = await User.findById(payload.id);
        if (!user) throw httpError(401, 'Пользователь не найден');
        if (user.blocked) throw httpError(403, 'Аккаунт заблокирован');

        req.user = user;
        next();
    } catch (err) {
        next(err);
    }
}
