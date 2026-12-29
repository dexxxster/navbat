import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
    {
        // Связи: запись принадлежит клиенту, мастеру и услуге
        client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        master: { type: mongoose.Schema.Types.ObjectId, ref: 'Master', required: true },
        service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
        startsAt: { type: Date, required: true },
        endsAt: { type: Date, required: true },
        status: {
            type: String,
            enum: ['pending', 'confirmed', 'cancelled', 'done'],
            default: 'pending',
        },
        // true, пока запись не отменена: по этому полю работает защита от двойной записи
        active: { type: Boolean, default: true },
        // Название и цену копируем в запись: если мастер потом изменит услугу, у клиента останется как было
        serviceTitle: { type: String, required: true },
        price: { type: Number, required: true },
        note: { type: String, trim: true, maxlength: [200, 'Комментарий слишком длинный'], default: '' },
        // Флаги напоминаний в Telegram (понадобятся в модуле с ботом)
        reminder24Sent: { type: Boolean, default: false },
        reminder2Sent: { type: Boolean, default: false },
    },
    { timestamps: true }
);

// Главная защита: у одного мастера не может быть двух активных записей на одно время.
// Условие partialFilterExpression: отменённые записи в индексе не участвуют
bookingSchema.index({ master: 1, startsAt: 1 }, { unique: true, partialFilterExpression: { active: true } });
bookingSchema.index({ client: 1, startsAt: -1 });

export default mongoose.model('Booking', bookingSchema);
