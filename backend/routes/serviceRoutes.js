import { Router } from 'express';
import * as serviceController from '../controllers/serviceController.js';
import { auth } from '../middleware/auth.js';
import { checkRole } from '../middleware/checkRole.js';

const router = Router();

// Все маршруты услуг только для мастера
router.use(auth, checkRole('master'));

router.get('/mine', serviceController.list);
router.post('/', serviceController.create);
router.put('/:id', serviceController.update);
router.delete('/:id', serviceController.remove);

export default router;
