import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema(
    {
        // Связь 1 ко многим: у мастера много услуг
        master: { type: mongoose.Schema.Types.ObjectId, ref: 'Master', required: true, index: true },
        title: {
            type: String,
            required: [true, 'Укажите название услуги'],
            trim: true,
            minlength: [2, 'Название услуги слишком короткое'],
            maxlength: [80, 'Название услуги слишком длинное'],
        },
        price: {
            type: Number,
            required: [true, 'Укажите цену'],
            min: [0, 'Цена не может быть отрицательной'],
            max: [100000000, 'Слишком большая цена'],
            validate: { validator: Number.isInteger, message: 'Цена должна быть целым числом (в сумах)' },
        },
        // Длительность кратна 30 минутам: так проще строить сетку свободного времени
        durationMin: {
            type: Number,
            required: [true, 'Укажите длительность'],
            min: [30, 'Минимальная длительность 30 минут'],
            max: [480, 'Максимальная длительность 480 минут'],
            validate: { validator: (v) => v % 30 === 0, message: 'Длительность должна быть кратна 30 минутам' },
        },
        // Услугу «удаляем» мягко: active = false. Так старые записи клиентов не теряют данные об услуге
        active: { type: Boolean, default: true },
    },
    { timestamps: true }
);

export default mongoose.model('Service', serviceSchema);
