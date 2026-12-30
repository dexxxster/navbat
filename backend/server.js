import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { ensureAdmin } from './seed/seedAdmin.js';
import { startBot, stopBot } from './bot/index.js';
import { startReminders } from './jobs/reminders.js';

async function start() {
    await connectDB();
    await ensureAdmin();
    await startBot();
    startReminders();
    app.listen(env.PORT, () => console.log(`Backend запущен на порту ${env.PORT}`));
}

start().catch((err) => {
    console.error('Не удалось запустить сервер:', err.message);
    process.exit(1);
});

// Аккуратная остановка бота при выходе
process.once('SIGINT', () => stopBot('SIGINT'));
process.once('SIGTERM', () => stopBot('SIGTERM'));

// nodemon перезапускает сервер сигналом SIGUSR2: сначала останавливаем бота, потом отдаём сигнал дальше
process.once('SIGUSR2', () => {
    stopBot('SIGUSR2');
    process.kill(process.pid, 'SIGUSR2');
});
