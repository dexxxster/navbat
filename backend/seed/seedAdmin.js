import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { env } from '../config/env.js';

// Создаёт администратора при запуске, если его ещё нет (email и пароль берутся из .env)
export async function ensureAdmin() {
    if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
        console.log('ADMIN_EMAIL и ADMIN_PASSWORD не заданы: администратор не создаётся');
        return;
    }

    const exists = await User.findOne({ email: env.ADMIN_EMAIL.toLowerCase() });
    if (exists) return;

    const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 10);
    await User.create({ name: 'Администратор', email: env.ADMIN_EMAIL, passwordHash, role: 'admin' });
    console.log(`Администратор создан: ${env.ADMIN_EMAIL}`);
}
