import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { adminMiddleware } from '../middleware/admin.middleware.js';
import {
  createEventController,
  deleteEventController,
  getEventsController,
  searchEventsController,
  updateEventController,
} from '../controllers/event.controller.js';
import {
  addSeatsController,
  bookEventController,
} from '../controllers/booking.controller.js';

const router = Router();

router.use(authMiddleware);

router.get('/', getEventsController(prisma));
router.get('/search', searchEventsController(prisma));
router.post('/', adminMiddleware, createEventController(prisma));
router.put('/:id', adminMiddleware, updateEventController(prisma));
router.delete('/:id', adminMiddleware, deleteEventController(prisma));
router.post('/:id/book', bookEventController(prisma));
router.post('/:id/add-seats', adminMiddleware, addSeatsController(prisma));

export default router;
