// Разбирает ?page=2&limit=10 и ограничивает значения
export function getPaging(query) {
    const page = Math.max(parseInt(query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(query.limit) || 10, 1), 50);
    return { page, limit, skip: (page - 1) * limit };
}
