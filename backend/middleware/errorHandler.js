import { env } from '../config/env.js';

// Единый обработчик ошибок: все ошибки попадают сюда через next(error)
export function errorHandler(err, req, res, next) {
    let status = err.status || 500;
    let message = err.message || 'Ошибка сервера';

    // Ошибка валидации mongoose (например, не заполнено обязательное поле)
    if (err.name === 'ValidationError') {
        status = 400;
        message = Object.values(err.errors).map((e) => e.message).join(', ');
    }

    // Неверный формат id в запросе
    if (err.name === 'CastError') {
        status = 400;
        message = 'Неверный формат id';
    }

    // Нарушение уникальности (например, такой email уже есть)
    if (err.code === 11000) {
        status = 409;
        message = 'Такая запись уже существует';
    }

    // Сломанный JSON в теле запроса
    if (err.type === 'entity.parse.failed') {
        status = 400;
        message = 'Неверный формат JSON';
    }

    // Внутренние ошибки пишем в консоль, а пользователю показываем коротко
    if (status === 500) {
        console.error(err);
        if (env.NODE_ENV === 'production') message = 'Ошибка сервера';
    }

    res.status(status).json({ message });
}
