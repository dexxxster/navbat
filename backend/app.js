import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';

import { env } from './config/env.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import masterRoutes from './routes/masterRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import telegramRoutes from './routes/telegramRoutes.js';
import { webhook } from './controllers/telegramController.js';

const app = express();

// Render и Vercel стоят за прокси: нужно, чтобы rate limit видел настоящий IP
app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());

// Webhook бота подключаем ДО общего лимита запросов: его вызывает Telegram, а не пользователь
app.post('/api/telegram/webhook', webhook);

app.use('/api', apiLimiter);

// Проверка работы (по ней же будем будить Render)
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        uptime: Math.round(process.uptime()),
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/masters', masterRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/telegram', telegramRoutes);
// Дальше подключим: admin

app.use(notFound);
app.use(errorHandler);

export default app;
