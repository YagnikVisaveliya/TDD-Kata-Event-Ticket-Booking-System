import type { Response } from 'express';
import type { PrismaClient } from '../../generated/prisma/client.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { createResponse } from '../utils/api-response.js';
import { isNonEmptyString, isValidWholeNumber } from '../utils/validation.js';

export function bookEventController(prisma: PrismaClient) {
  return async (req: AuthenticatedRequest, res: Response) => {
    try {
      const eventId = String(req.params?.id ?? '');
      const userId = req.user?.id;
      const { tickets } = req.body ?? {};

      if (!userId) {
        return res.status(401).json(createResponse(false, 'Authentication required', null));
      }

      if (!isNonEmptyString(eventId)) {
        return res.status(400).json(createResponse(false, 'Event ID is required', null));
      }

      if (!isValidWholeNumber(tickets, 1)) {
        return res
          .status(400)
          .json(createResponse(false, 'Tickets must be a whole number of at least 1', null));
      }

      const result = await prisma.$transaction(async (tx) => {
        const user = await tx.user.findUnique({ where: { id: userId } });
        if (!user) {
          return {
            status: 401 as const,
            message: 'User session is no longer valid. Please sign in again.',
            data: null,
          };
        }

        const event = await tx.event.findUnique({ where: { id: eventId } });
        if (!event) {
          return { status: 404 as const, message: 'Event not found', data: null };
        }

        const now = new Date();
        if (new Date(event.dateTime) <= now) {
          return {
            status: 400 as const,
            message: 'Cannot book tickets for a past or already started event',
            data: null,
          };
        }

        if (event.seatsAvailable < tickets) {
          return {
            status: 400 as const,
            message: `Insufficient seats available (${event.seatsAvailable} remaining)`,
            data: null,
          };
        }

        const updatedCount = await tx.event.updateMany({
          where: {
            id: eventId,
            seatsAvailable: { gte: tickets },
            dateTime: { gt: now },
          },
          data: {
            seatsAvailable: { decrement: tickets },
          },
        });

        if (updatedCount.count === 0) {
          return {
            status: 400 as const,
            message: 'Insufficient seats available or event has already started',
            data: null,
          };
        }

        const totalPrice = Number((Number(event.ticketPrice) * tickets).toFixed(2));

        const booking = await tx.booking.create({
          data: {
            userId,
            eventId,
            tickets,
            totalPrice,
            bookedAt: now,
            status: 'CONFIRMED',
          },
          include: {
            event: true,
          },
        });

        return {
          status: 201 as const,
          message: 'Tickets booked successfully',
          data: booking,
        };
      });

      return res
        .status(result.status)
        .json(createResponse(result.status === 201, result.message, result.data));
    } catch (error) {
      console.error('Book event error:', error);
      return res.status(500).json(createResponse(false, 'Internal server error', null));
    }
  };
}

export function addSeatsController(prisma: PrismaClient) {
  return async (req: AuthenticatedRequest, res: Response) => {
    try {
      const eventId = String(req.params?.id ?? '');
      const { seats } = req.body ?? {};

      if (!isNonEmptyString(eventId)) {
        return res.status(400).json(createResponse(false, 'Event ID is required', null));
      }

      if (!isValidWholeNumber(seats, 1)) {
        return res
          .status(400)
          .json(createResponse(false, 'Seats must be a whole number of at least 1', null));
      }

      const existing = await prisma.event.findUnique({ where: { id: eventId } });
      if (!existing) {
        return res.status(404).json(createResponse(false, 'Event not found', null));
      }

      const updatedEvent = await prisma.event.update({
        where: { id: eventId },
        data: {
          seatsAvailable: { increment: seats },
        },
      });

      return res
        .status(200)
        .json(createResponse(true, 'Seats added successfully', updatedEvent));
    } catch (error) {
      console.error('Add seats error:', error);
      return res.status(500).json(createResponse(false, 'Internal server error', null));
    }
  };
}

export function getMyBookingsController(prisma: PrismaClient) {
  return async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json(createResponse(false, 'Authentication required', null));
      }

      const bookings = await prisma.booking.findMany({
        where: { userId },
        include: {
          event: true,
        },
        orderBy: { bookedAt: 'desc' },
      });

      return res
        .status(200)
        .json(createResponse(true, 'Bookings retrieved successfully', bookings));
    } catch (error) {
      console.error('Get my bookings error:', error);
      return res.status(500).json(createResponse(false, 'Internal server error', null));
    }
  };
}

export function cancelBookingController(prisma: PrismaClient) {
  return async (req: AuthenticatedRequest, res: Response) => {
    try {
      const bookingId = String(req.params?.id ?? '');
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json(createResponse(false, 'Authentication required', null));
      }

      if (!isNonEmptyString(bookingId)) {
        return res.status(400).json(createResponse(false, 'Booking ID is required', null));
      }

      const result = await prisma.$transaction(async (tx) => {
        const booking = await tx.booking.findUnique({
          where: { id: bookingId },
          include: { event: true },
        });

        if (!booking) {
          return { status: 404 as const, message: 'Booking not found', data: null };
        }

        if (booking.userId !== userId) {
          return {
            status: 403 as const,
            message: 'You are not authorized to cancel this booking',
            data: null,
          };
        }

        if (booking.status === 'CANCELLED') {
          return {
            status: 400 as const,
            message: 'Booking is already cancelled',
            data: null,
          };
        }

        const now = new Date();
        if (new Date(booking.event.dateTime) <= now) {
          return {
            status: 400 as const,
            message: 'Cannot cancel booking after the event has started',
            data: null,
          };
        }

        const updatedBooking = await tx.booking.updateMany({
          where: { id: bookingId, status: 'CONFIRMED' },
          data: { status: 'CANCELLED' },
        });

        if (updatedBooking.count === 0) {
          return {
            status: 400 as const,
            message: 'Booking is already cancelled',
            data: null,
          };
        }

        const updatedEvent = await tx.event.update({
          where: { id: booking.eventId },
          data: {
            seatsAvailable: { increment: booking.tickets },
          },
        });

        return {
          status: 200 as const,
          message: 'Booking cancelled successfully',
          data: {
            ...booking,
            status: 'CANCELLED',
            event: updatedEvent,
          },
        };
      });

      return res
        .status(result.status)
        .json(createResponse(result.status === 200, result.message, result.data));
    } catch (error) {
      console.error('Cancel booking error:', error);
      return res.status(500).json(createResponse(false, 'Internal server error', null));
    }
  };
}
