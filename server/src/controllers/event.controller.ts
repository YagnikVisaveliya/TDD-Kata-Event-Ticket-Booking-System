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

export function searchEventsController(prisma: PrismaClient) {
  return async (req: Request, res: Response) => {
    try {
      const {
        name,
        venue,
        category,
        startDate,
        endDate,
        minPrice,
        maxPrice,
        page: pageParam,
        limit: limitParam,
        includePast,
      } = req.query ?? {};

      const page = pageParam !== undefined ? Number(pageParam) : 1;
      const limit = limitParam !== undefined ? Number(limitParam) : 9;

      if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
        return res
          .status(400)
          .json(createResponse(false, 'Invalid pagination parameters', null));
      }

      const where: Record<string, any> = {};

      if (isNonEmptyString(name)) {
        where.name = { contains: name.trim(), mode: 'insensitive' };
      }
      if (isNonEmptyString(venue)) {
        where.venue = { contains: venue.trim(), mode: 'insensitive' };
      }
      if (isNonEmptyString(category)) {
        where.category = { contains: category.trim(), mode: 'insensitive' };
      }

      let parsedStart: Date | null = null;
      let parsedEnd: Date | null = null;

      if (isNonEmptyString(startDate)) {
        parsedStart = parseValidDate(startDate);
        if (!parsedStart) {
          return res.status(400).json(createResponse(false, 'Invalid startDate', null));
        }
      }

      if (isNonEmptyString(endDate)) {
        parsedEnd = parseValidDate(endDate);
        if (!parsedEnd) {
          return res.status(400).json(createResponse(false, 'Invalid endDate', null));
        }
        if (/^\d{4}-\d{2}-\d{2}$/.test(endDate.trim())) {
          parsedEnd.setUTCHours(23, 59, 59, 999);
        }
      }

      if (parsedStart && parsedEnd && parsedStart > parsedEnd) {
        return res
          .status(400)
          .json(createResponse(false, 'startDate cannot be after endDate', null));
      }

      if (parsedStart || parsedEnd) {
        where.dateTime = {};
        if (parsedStart) where.dateTime.gte = parsedStart;
        if (parsedEnd) where.dateTime.lte = parsedEnd;
      } else if (includePast !== 'true') {
        where.dateTime = { gte: new Date() };
      }

      let parsedMinPrice: number | undefined;
      let parsedMaxPrice: number | undefined;

      if (isNonEmptyString(minPrice)) {
        parsedMinPrice = Number(minPrice);
        if (!isValidNonNegativeNumber(parsedMinPrice)) {
          return res
            .status(400)
            .json(createResponse(false, 'minPrice must be a non-negative number', null));
        }
      }

      if (isNonEmptyString(maxPrice)) {
        parsedMaxPrice = Number(maxPrice);
        if (!isValidNonNegativeNumber(parsedMaxPrice)) {
          return res
            .status(400)
            .json(createResponse(false, 'maxPrice must be a non-negative number', null));
        }
      }

      if (
        parsedMinPrice !== undefined &&
        parsedMaxPrice !== undefined &&
        parsedMinPrice > parsedMaxPrice
      ) {
        return res
          .status(400)
          .json(createResponse(false, 'minPrice cannot exceed maxPrice', null));
      }

      if (parsedMinPrice !== undefined || parsedMaxPrice !== undefined) {
        where.ticketPrice = {};
        if (parsedMinPrice !== undefined) where.ticketPrice.gte = parsedMinPrice;
        if (parsedMaxPrice !== undefined) where.ticketPrice.lte = parsedMaxPrice;
      }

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
      console.error('Search events error:', error);
      return res.status(500).json(createResponse(false, 'Internal server error', null));
    }
  };
}

export function updateEventController(prisma: PrismaClient) {
  return async (req: Request, res: Response) => {
    try {
      const id = String(req.params?.id ?? '');
      if (!isNonEmptyString(id)) {
        return res.status(400).json(createResponse(false, 'Event ID is required', null));
      }

      const existing = await prisma.event.findUnique({ where: { id } });
      if (!existing) {
        return res.status(404).json(createResponse(false, 'Event not found', null));
      }

      const {
        eventCode,
        name,
        venue,
        category,
        dateTime,
        ticketPrice,
        seatsAvailable,
      } = req.body ?? {};

      const updateData: Record<string, any> = {};

      if (eventCode !== undefined) {
        if (!isNonEmptyString(eventCode)) {
          return res
            .status(400)
            .json(createResponse(false, 'eventCode cannot be empty', null));
        }
        const normalizedCode = eventCode.trim();
        const duplicate = await prisma.event.findFirst({
          where: {
            eventCode: normalizedCode,
            NOT: { id },
          },
        });
        if (duplicate) {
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
        updateData.eventCode = normalizedCode;
      }

      if (name !== undefined) {
        if (!isNonEmptyString(name)) {
          return res.status(400).json(createResponse(false, 'name cannot be empty', null));
        }
        updateData.name = name.trim();
      }

      if (venue !== undefined) {
        if (!isNonEmptyString(venue)) {
          return res.status(400).json(createResponse(false, 'venue cannot be empty', null));
        }
        updateData.venue = venue.trim();
      }

      if (category !== undefined) {
        if (!isNonEmptyString(category)) {
          return res.status(400).json(createResponse(false, 'category cannot be empty', null));
        }
        updateData.category = category.trim();
      }

      if (dateTime !== undefined) {
        const parsedDate = parseValidDate(dateTime);
        if (!parsedDate) {
          return res
            .status(400)
            .json(createResponse(false, 'Valid event dateTime is required', null));
        }
        updateData.dateTime = parsedDate;
      }

      if (ticketPrice !== undefined) {
        const numericPrice =
          typeof ticketPrice === 'string' ? Number(ticketPrice) : ticketPrice;
        if (!isValidNonNegativeNumber(numericPrice)) {
          return res
            .status(400)
            .json(
              createResponse(false, 'ticketPrice must be a non-negative number', null)
            );
        }
        updateData.ticketPrice = numericPrice;
      }

      if (seatsAvailable !== undefined) {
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
        updateData.seatsAvailable = numericSeats;
      }

      const updated = await prisma.event.update({
        where: { id },
        data: updateData,
      });

      return res
        .status(200)
        .json(createResponse(true, 'Event updated successfully', updated));
    } catch (error) {
      console.error('Update event error:', error);
      return res.status(500).json(createResponse(false, 'Internal server error', null));
    }
  };
}

export function deleteEventController(prisma: PrismaClient) {
  return async (req: Request, res: Response) => {
    try {
      const id = String(req.params?.id ?? '');
      if (!isNonEmptyString(id)) {
        return res.status(400).json(createResponse(false, 'Event ID is required', null));
      }

      const existing = await prisma.event.findUnique({ where: { id } });
      if (!existing) {
        return res.status(404).json(createResponse(false, 'Event not found', null));
      }

      await prisma.event.delete({ where: { id } });

      return res
        .status(200)
        .json(createResponse(true, 'Event deleted successfully', null));
    } catch (error) {
      console.error('Delete event error:', error);
      return res.status(500).json(createResponse(false, 'Internal server error', null));
    }
  };
}
