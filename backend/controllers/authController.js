import * as authService from '../services/authService.js';
import { clearAuthCookie, setAuthCookie } from '../utils/jwt.js';

// Что отдаём клиенту о пользователе (без пароля и служебных полей)
function publicUser(user) {
    return { id: user._id, name: user.name, email: user.email, role: user.role };
}

export async function register(req, res, next) {
    try {
        const { user, token } = await authService.register(req.body ?? {});
        setAuthCookie(res, token);
        res.status(201).json({ user: publicUser(user) });
    } catch (err) {
        next(err);
    }
}

export async function login(req, res, next) {
    try {
        const { user, token } = await authService.login(req.body ?? {});
        setAuthCookie(res, token);
        res.json({ user: publicUser(user) });
    } catch (err) {
        next(err);
    }
}

export function logout(req, res) {
    clearAuthCookie(res);
    res.json({ message: 'Вы вышли из аккаунта' });
}

export function me(req, res) {
    res.json({ user: publicUser(req.user) });
}
