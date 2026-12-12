import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { loginController, registerController } from '../controllers/auth.controller.js';

const router = Router();

router.post('/register', registerController(prisma));
router.post('/login', loginController(prisma));

export default router;
