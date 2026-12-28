import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const COOKIE_NAME = 'token';
const WEEK = 7 * 24 * 60 * 60 * 1000;

// В токен кладём только id и роль. Пароль и другие данные туда не попадают
export function signToken(user) {
    return jwt.sign({ id: String(user._id), role: user.role }, env.ACCESS_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token) {
    return jwt.verify(token, env.ACCESS_SECRET);
}

const cookieOptions = {
    httpOnly: true, // JavaScript на странице не может прочитать cookie
    secure: env.NODE_ENV === 'production', // на сайте с https cookie идёт только по защищённому соединению
    sameSite: 'lax',
};

export function setAuthCookie(res, token) {
    res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: WEEK });
}

export function clearAuthCookie(res) {
    res.clearCookie(COOKIE_NAME, cookieOptions);
}
