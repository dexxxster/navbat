import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { httpError } from '../utils/httpError.js';
import { signToken } from '../utils/jwt.js';

// Админом через регистрацию стать нельзя: можно выбрать только эти роли
const ALLOWED_ROLES = ['client', 'master'];

export async function register({ name, email, password, role }) {
    if (!password || String(password).length < 6) {
        throw httpError(400, 'Пароль должен быть не короче 6 символов');
    }

    const safeRole = ALLOWED_ROLES.includes(role) ? role : 'client';

    // String(...) превращает любое значение в строку и защищает от NoSQL-инъекций
    const exists = await User.findOne({ email: String(email).toLowerCase() });
    if (exists) throw httpError(409, 'Этот email уже зарегистрирован');

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await User.create({ name, email, passwordHash, role: safeRole });

    return { user, token: signToken(user) };
}

export async function login({ email, password }) {
    if (!email || !password) throw httpError(400, 'Укажите email и пароль');

    const user = await User.findOne({ email: String(email).toLowerCase() }).select('+passwordHash');

    // Одинаковое сообщение для «нет такого email» и «неверный пароль»: так не подсказываем, что именно не так
    const ok = user && (await bcrypt.compare(String(password), user.passwordHash));
    if (!ok) throw httpError(401, 'Неверный email или пароль');

    if (user.blocked) throw httpError(403, 'Аккаунт заблокирован');

    return { user, token: signToken(user) };
}
