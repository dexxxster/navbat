// Экранирует спецсимволы, чтобы пользователь не мог подставить свой шаблон поиска
export function escapeRegex(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
