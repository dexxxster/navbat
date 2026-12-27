import { rateLimit } from 'express-rate-limit';

// Общий лимит: не больше 300 запросов с одного адреса за 15 минут
export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Слишком много запросов, попробуйте позже' },
});
