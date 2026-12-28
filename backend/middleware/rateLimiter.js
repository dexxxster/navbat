import { rateLimit } from 'express-rate-limit';

// Общий лимит: не больше 300 запросов с одного адреса за 15 минут
export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Слишком много запросов, попробуйте позже' },
});

// Защита от подбора пароля: считаем только неудачные попытки входа и регистрации
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Слишком много попыток, попробуйте через 15 минут' },
});
