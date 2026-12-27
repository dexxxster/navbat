import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';

async function start() {
    await connectDB();
    app.listen(env.PORT, () => console.log(`Backend запущен на порту ${env.PORT}`));
}

start().catch((err) => {
    console.error('Не удалось запустить сервер:', err.message);
    process.exit(1);
});
