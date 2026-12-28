import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Укажите имя'],
            trim: true,
            minlength: [2, 'Имя слишком короткое'],
            maxlength: [50, 'Имя слишком длинное'],
        },
        email: {
            type: String,
            required: [true, 'Укажите email'],
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^\S+@\S+\.\S+$/, 'Неверный формат email'],
        },
        // select: false — хеш пароля не попадает в результаты запросов, пока его явно не попросят
        passwordHash: { type: String, required: true, select: false },
        role: { type: String, enum: ['client', 'master', 'admin'], default: 'client' },
        blocked: { type: Boolean, default: false },
        // Поля для Telegram-бота (понадобятся позже)
        telegramChatId: { type: Number, default: null },
        telegramCode: { type: String, default: null },
        telegramCodeExpires: { type: Date, default: null },
    },
    { timestamps: true }
);

export default mongoose.model('User', userSchema);
