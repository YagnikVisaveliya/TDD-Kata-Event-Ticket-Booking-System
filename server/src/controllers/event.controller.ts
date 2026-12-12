import type { Request, Response } from 'express';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { createResponse } from '../utils/api-response.js';
import {
  isNonEmptyString,
  isValidNonNegativeNumber,
  isValidWholeNumber,
  parseValidDate,
} from '../utils/validation.js';

export function createEventController(prisma: PrismaClient) {
  return async (req: Request, res: Response) => {
    try {
      const {
        eventCode,
        name,
        venue,
        category,
        dateTime,
        ticketPrice,
        seatsAvailable,
      } = req.body ?? {};

      if (
        !isNonEmptyString(eventCode) ||
        !isNonEmptyString(name) ||
        !isNonEmptyString(venue) ||
        !isNonEmptyString(category)
      ) {
        return res
          .status(400)
          .json(
            createResponse(
              false,
              'eventCode, name, venue, and category are required',
              null
            )
          );
      }

      const parsedDate = parseValidDate(dateTime);
      if (!parsedDate) {
        return res
          .status(400)
          .json(createResponse(false, 'Valid event dateTime is required', null));
      }

      const numericPrice = typeof ticketPrice === 'string' ? Number(ticketPrice) : ticketPrice;
      if (!isValidNonNegativeNumber(numericPrice)) {
        return res
          .status(400)
          .json(createResponse(false, 'ticketPrice must be a non-negative number', null));
      }

      const numericSeats =
        typeof seatsAvailable === 'string' ? Number(seatsAvailable) : seatsAvailable;
      if (!isValidWholeNumber(numericSeats, 0)) {
        return res
          .status(400)
          .json(
            createResponse(
              false,
              'seatsAvailable must be a whole number of at least 0',
              null
            )
          );
      }

      const normalizedCode = eventCode.trim();
      const existingEvent = await prisma.event.findUnique({
        where: { eventCode: normalizedCode },
      });

      if (existingEvent) {
        return res
          .status(409)
          .json(
            createResponse(
              false,
              `An event with event code '${normalizedCode}' already exists`,
              null
            )
          );
      }

      const createdEvent = await prisma.event.create({
        data: {
          eventCode: normalizedCode,
          name: name.trim(),
          venue: venue.trim(),
          category: category.trim(),
          dateTime: parsedDate,
          ticketPrice: numericPrice,
          seatsAvailable: numericSeats,
        },
      });

      return res
        .status(201)
        .json(createResponse(true, 'Event created successfully', createdEvent));
    } catch (error) {
      console.error('Create event error:', error);
      return res.status(500).json(createResponse(false, 'Internal server error', null));
    }
  };
}

export function getEventsController(prisma: PrismaClient) {
  return async (req: Request, res: Response) => {
    try {
      const pageParam = req.query?.page;
      const limitParam = req.query?.limit;
      const includePast = req.query?.includePast === 'true';

      const page = pageParam !== undefined ? Number(pageParam) : 1;
      const limit = limitParam !== undefined ? Number(limitParam) : 9;

      if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
        return res
          .status(400)
          .json(createResponse(false, 'Invalid pagination parameters', null));
      }

      const where = includePast ? {} : { dateTime: { gte: new Date() } };
      const skip = (page - 1) * limit;

      const [events, total] = await Promise.all([
        prisma.event.findMany({
          where,
          orderBy: { dateTime: 'asc' },
          skip,
          take: limit,
        }),
        prisma.event.count({ where }),
      ]);

      const totalPages = Math.ceil(total / limit) || 1;

      return res.status(200).json(
        createResponse(true, 'Events retrieved successfully', {
          events,
          pagination: {
            total,
            page,
            limit,
            totalPages,
          },
        })
      );
    } catch (error) {
      console.error('Get events error:', error);
      return res.status(500).json(createResponse(false, 'Internal server error', null));
    }
  };
}
