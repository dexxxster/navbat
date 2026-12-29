// Время в базе хранится в UTC, а считаем и показываем по Ташкенту (UTC+5, летнего времени нет)
const OFFSET_MS = 5 * 60 * 60 * 1000;

// Проверяет строку вида 2026-12-30 и то, что такая дата существует в календаре
export function isValidDate(dateStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr))) return false;
    const [y, m, d] = dateStr.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

// Момент времени по дате и времени в Ташкенте: toUtc('2026-12-30', '10:00')
export function toUtc(dateStr, timeStr) {
    return new Date(`${dateStr}T${timeStr}:00+05:00`);
}

// День недели: 1 — понедельник, 7 — воскресенье
export function dayOfWeek(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    return day === 0 ? 7 : day;
}

// Сегодняшняя дата в Ташкенте
export function todayString() {
    return new Date(Date.now() + OFFSET_MS).toISOString().slice(0, 10);
}

export function addDays(dateStr, days) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

// '10:30' -> 630 минут от начала суток, и обратно
export function toMinutes(timeStr) {
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
}

export function fromMinutes(total) {
    const h = String(Math.floor(total / 60)).padStart(2, '0');
    const m = String(total % 60).padStart(2, '0');
    return `${h}:${m}`;
}

// Дата и время по Ташкенту из момента в UTC
export function formatDate(date) {
    return new Date(date.getTime() + OFFSET_MS).toISOString().slice(0, 10);
}

export function formatTime(date) {
    return new Date(date.getTime() + OFFSET_MS).toISOString().slice(11, 16);
}
