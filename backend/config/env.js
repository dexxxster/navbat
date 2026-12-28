import 'dotenv/config';

// Обязательные переменные: без них сервер не запускается
const required = ['MONGO_URL', 'ACCESS_SECRET', 'CLIENT_URL'];

for (const name of required) {
    if (!process.env[name]) {
        console.error(`Не задана переменная окружения ${name}`);
        process.exit(1);
    }
}

export const env = {
    PORT: process.env.PORT || 5000,
    NODE_ENV: process.env.NODE_ENV || 'development',
    MONGO_URL: process.env.MONGO_URL,
    ACCESS_SECRET: process.env.ACCESS_SECRET,
    CLIENT_URL: process.env.CLIENT_URL,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
};
