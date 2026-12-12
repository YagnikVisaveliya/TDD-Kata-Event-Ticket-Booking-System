import type { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { createResponse } from '../utils/api-response.js';

export function registerController(prisma: PrismaClient) {
  return async (req: Request, res: Response) => {
    try {
      const { name, email, password } = req.body ?? {};

      if (typeof name !== 'string' || name.trim().length === 0) {
        return res.status(400).json(createResponse(false, 'Name is required', null));
      }

      if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return res.status(400).json(createResponse(false, 'Valid email is required', null));
      }

      if (typeof password !== 'string' || password.length < 8) {
        return res
          .status(400)
          .json(createResponse(false, 'Password must be at least 8 characters long', null));
      }

      const normalizedEmail = email.trim().toLowerCase();

      const existingUser = await prisma.user.findUnique({
        where: { email: normalizedEmail },
      });

      if (existingUser) {
        return res
          .status(409)
          .json(createResponse(false, 'User with this email already exists', null));
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const createdUser = await prisma.user.create({
        data: {
          name: name.trim(),
          email: normalizedEmail,
          password: hashedPassword,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      return res
        .status(201)
        .json(createResponse(true, 'User registered successfully', createdUser));
    } catch (error) {
      console.error('Register error:', error);
      return res.status(500).json(createResponse(false, 'Internal server error', null));
    }
  };
}

export function loginController(prisma: PrismaClient) {
  return async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body ?? {};

      if (typeof email !== 'string' || email.trim().length === 0 || typeof password !== 'string' || password.length === 0) {
        return res.status(400).json(createResponse(false, 'Email and password are required', null));
      }

      const normalizedEmail = email.trim().toLowerCase();
      const user = await prisma.user.findUnique({
        where: { email: normalizedEmail },
      });

      if (!user) {
        return res.status(401).json(createResponse(false, 'Invalid email or password', null));
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json(createResponse(false, 'Invalid email or password', null));
      }

      const jwtSecret = process.env.JWT_SECRET;
      if (!jwtSecret) {
        throw new Error('JWT_SECRET environment variable is not set');
      }

      const token = jwt.sign(
        { id: user.id, role: user.role },
        jwtSecret,
        { expiresIn: '24h' }
      );

      return res.status(200).json(
        createResponse(true, 'Login successful', {
          token,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
          },
        })
      );
    } catch (error) {
      console.error('Login error:', error);
      return res.status(500).json(createResponse(false, 'Internal server error', null));
    }
  };
}
