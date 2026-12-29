import mongoose from 'mongoose';
import { CATEGORIES } from '../utils/constants.js';

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const masterSchema = new mongoose.Schema(
    {
        // Связь 1 к 1: у одного пользователя-мастера один профиль
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
        category: {
            type: String,
            enum: { values: CATEGORIES, message: 'Неизвестная категория' },
            default: 'other',
        },
        district: { type: String, trim: true, maxlength: [60, 'Район слишком длинный'], default: '' },
        address: { type: String, trim: true, maxlength: [120, 'Адрес слишком длинный'], default: '' },
        bio: { type: String, trim: true, maxlength: [500, 'Описание слишком длинное'], default: '' },
        // Рабочие дни: 1 — понедельник, 7 — воскресенье
        workDays: {
            type: [Number],
            default: [1, 2, 3, 4, 5, 6],
            validate: {
                validator: (days) => days.length > 0 && days.every((d) => Number.isInteger(d) && d >= 1 && d <= 7),
                message: 'Рабочие дни: числа от 1 (пн) до 7 (вс)',
            },
        },
        startTime: { type: String, default: '10:00', match: [timeRegex, 'Время начала в формате ЧЧ:ММ'] },
        endTime: { type: String, default: '19:00', match: [timeRegex, 'Время конца в формате ЧЧ:ММ'] },
    },
    { timestamps: true }
);

// Индекс ускоряет фильтрацию каталога
masterSchema.index({ category: 1, district: 1 });

export default mongoose.model('Master', masterSchema);
