import type { Request, Response } from 'express';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { createResponse } from '../utils/api-response.js';
import {
  isNonEmptyString,
  isValidNonNegativeNumber,
  isValidWholeNumber,
  parseValidDate,
} from '../utils/validation.js';

interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

function parsePagination(query: Request['query']): PaginationParams | null {
  const page = query?.page !== undefined ? Number(query.page) : 1;
  const limit = query?.limit !== undefined ? Number(query.limit) : 9;

  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    return null;
  }

  return { page, limit, skip: (page - 1) * limit };
}

async function fetchPaginatedEvents(
  prisma: PrismaClient,
  where: Record<string, any>,
  pagination: PaginationParams
) {
  const [events, total] = await Promise.all([
    prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
      skip: pagination.skip,
      take: pagination.limit,
    }),
    prisma.event.count({ where }),
  ]);

  return {
    events,
    pagination: {
      total,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: Math.ceil(total / pagination.limit) || 1,
    },
  };
}

function parseNumberInput(value: unknown): number {
  return typeof value === 'string' ? Number(value) : (value as number);
}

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
          .json(createResponse(false, 'eventCode, name, venue, and category are required', null));
      }

      const parsedDate = parseValidDate(dateTime);
      if (!parsedDate) {
        return res
          .status(400)
          .json(createResponse(false, 'Valid event dateTime is required', null));
      }

      if (parsedDate <= new Date()) {
        return res
          .status(400)
          .json(
            createResponse(
              false,
              'Event dateTime must be in the future (after current time)',
              null
            )
          );
      }

      const numericPrice = parseNumberInput(ticketPrice);
      if (!isValidNonNegativeNumber(numericPrice)) {
        return res
          .status(400)
          .json(createResponse(false, 'ticketPrice must be a non-negative number', null));
      }

      const numericSeats = parseNumberInput(seatsAvailable);
      if (!isValidWholeNumber(numericSeats, 0)) {
        return res
          .status(400)
          .json(createResponse(false, 'seatsAvailable must be a whole number of at least 0', null));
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
      const pagination = parsePagination(req.query);
      if (!pagination) {
        return res
          .status(400)
          .json(createResponse(false, 'Invalid pagination parameters', null));
      }

      const includePast = req.query?.includePast === 'true';
      const where = includePast ? {} : { dateTime: { gte: new Date() } };
      const result = await fetchPaginatedEvents(prisma, where, pagination);

      return res
        .status(200)
        .json(createResponse(true, 'Events retrieved successfully', result));
    } catch (error) {
      console.error('Get events error:', error);
      return res.status(500).json(createResponse(false, 'Internal server error', null));
    }
  };
}

export function searchEventsController(prisma: PrismaClient) {
  return async (req: Request, res: Response) => {
    try {
      const pagination = parsePagination(req.query);
      if (!pagination) {
        return res
          .status(400)
          .json(createResponse(false, 'Invalid pagination parameters', null));
      }

      const {
        name,
        venue,
        category,
        startDate,
        endDate,
        minPrice,
        maxPrice,
        includePast,
      } = req.query ?? {};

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

      const parsedStart = isNonEmptyString(startDate) ? parseValidDate(startDate) : null;
      if (isNonEmptyString(startDate) && !parsedStart) {
        return res.status(400).json(createResponse(false, 'Invalid startDate', null));
      }

      const parsedEnd = isNonEmptyString(endDate) ? parseValidDate(endDate) : null;
      if (isNonEmptyString(endDate)) {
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
        where.dateTime = {
          ...(parsedStart ? { gte: parsedStart } : {}),
          ...(parsedEnd ? { lte: parsedEnd } : {}),
        };
      } else if (includePast !== 'true') {
        where.dateTime = { gte: new Date() };
      }

      const parsedMinPrice = isNonEmptyString(minPrice) ? Number(minPrice) : undefined;
      if (parsedMinPrice !== undefined && !isValidNonNegativeNumber(parsedMinPrice)) {
        return res
          .status(400)
          .json(createResponse(false, 'minPrice must be a non-negative number', null));
      }

      const parsedMaxPrice = isNonEmptyString(maxPrice) ? Number(maxPrice) : undefined;
      if (parsedMaxPrice !== undefined && !isValidNonNegativeNumber(parsedMaxPrice)) {
        return res
          .status(400)
          .json(createResponse(false, 'maxPrice must be a non-negative number', null));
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
        where.ticketPrice = {
          ...(parsedMinPrice !== undefined ? { gte: parsedMinPrice } : {}),
          ...(parsedMaxPrice !== undefined ? { lte: parsedMaxPrice } : {}),
        };
      }

      const result = await fetchPaginatedEvents(prisma, where, pagination);
      return res
        .status(200)
        .json(createResponse(true, 'Events retrieved successfully', result));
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
          return res.status(400).json(createResponse(false, 'eventCode cannot be empty', null));
        }
        const normalizedCode = eventCode.trim();
        const duplicate = await prisma.event.findFirst({
          where: { eventCode: normalizedCode, NOT: { id } },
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

      for (const [field, value] of Object.entries({ name, venue, category })) {
        if (value !== undefined) {
          if (!isNonEmptyString(value)) {
            return res
              .status(400)
              .json(createResponse(false, `${field} cannot be empty`, null));
          }
          updateData[field] = value.trim();
        }
      }

      if (dateTime !== undefined) {
        const parsedDate = parseValidDate(dateTime);
        if (!parsedDate) {
          return res
            .status(400)
            .json(createResponse(false, 'Valid event dateTime is required', null));
        }
        if (parsedDate <= new Date()) {
          return res
            .status(400)
            .json(
              createResponse(
                false,
                'Event dateTime must be in the future (after current time)',
                null
              )
            );
        }
        updateData.dateTime = parsedDate;
      }

      if (ticketPrice !== undefined) {
        const numericPrice = parseNumberInput(ticketPrice);
        if (!isValidNonNegativeNumber(numericPrice)) {
          return res
            .status(400)
            .json(createResponse(false, 'ticketPrice must be a non-negative number', null));
        }
        updateData.ticketPrice = numericPrice;
      }

      if (seatsAvailable !== undefined) {
        const numericSeats = parseNumberInput(seatsAvailable);
        if (!isValidWholeNumber(numericSeats, 0)) {
          return res
            .status(400)
            .json(
              createResponse(false, 'seatsAvailable must be a whole number of at least 0', null)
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
