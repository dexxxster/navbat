import { Router } from 'express';
import * as telegramController from '../controllers/telegramController.js';
import { auth } from '../middleware/auth.js';

const router = Router();

// Маршрут webhook подключён в app.js отдельно (он без входа и без лимита запросов)
router.post('/link-code', auth, telegramController.linkCode);
router.get('/status', auth, telegramController.status);
router.delete('/link', auth, telegramController.unlink);

export default router;
