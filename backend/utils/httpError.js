// Создаёт ошибку с HTTP-статусом.
// Использование: throw httpError(404, 'Мастер не найден')
export function httpError(status, message) {
    const error = new Error(message);
    error.status = status;
    return error;
}
