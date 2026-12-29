import { Router } from 'express';
import * as masterController from '../controllers/masterController.js';
import { auth } from '../middleware/auth.js';
import { checkRole } from '../middleware/checkRole.js';

const router = Router();

// Каталог и профиль мастера видят все
router.get('/', masterController.catalog);

// Свой профиль: только мастер. Эти маршруты должны стоять выше '/:id'
router.get('/me', auth, checkRole('master'), masterController.getMine);
router.put('/me', auth, checkRole('master'), masterController.saveMine);

router.get('/:id/slots', masterController.slots);
router.get('/:id', masterController.getOne);

export default router;
