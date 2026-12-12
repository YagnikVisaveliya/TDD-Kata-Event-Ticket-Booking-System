import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import {
  cancelBookingController,
  getMyBookingsController,
} from '../controllers/booking.controller.js';

const router = Router();

router.use(authMiddleware);

router.get('/me', getMyBookingsController(prisma));
router.post('/:id/cancel', cancelBookingController(prisma));

export default router;
