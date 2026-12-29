import { Router } from 'express';
import * as bookingController from '../controllers/bookingController.js';
import { auth } from '../middleware/auth.js';
import { checkRole } from '../middleware/checkRole.js';

const router = Router();

// Все маршруты записей только для вошедших
router.use(auth);

router.post('/', checkRole('client'), bookingController.create);

// '/mine' и '/master' должны стоять выше '/:id'
router.get('/mine', checkRole('client'), bookingController.listMine);
router.get('/master', checkRole('master'), bookingController.listMaster);

router.patch('/:id/status', checkRole('master'), bookingController.setStatus);
router.patch('/:id', checkRole('client'), bookingController.reschedule);
router.delete('/:id', checkRole('client'), bookingController.cancel);

export default router;
