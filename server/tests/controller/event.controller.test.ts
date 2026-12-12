import { describe, test, mock } from 'node:test';
import assert from 'node:assert';
import {
  createEventController,
  getEventsController,
  searchEventsController,
  updateEventController,
  deleteEventController,
} from '../../src/controllers/event.controller.js';

function createMockRes() {
  const json = mock.fn();
  const status = mock.fn(() => ({ json }));
  const res: any = { status };
  return { res, status, json };
}

function createFakePrisma(overrides: any = {}) {
  return {
    event: {
      findUnique: mock.fn(async () => null),
      findFirst: mock.fn(async () => null),
      create: mock.fn(async ({ data }: any) => ({ id: 'evt-1', ...data })),
      findMany: mock.fn(async () => []),
      count: mock.fn(async () => 0),
      ...overrides,
    },
  };
}

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

describe('createEventController', () => {
  test('returns 201 with created event on valid input', async () => {
    const fakePrisma = createFakePrisma();
    const req: any = {
      body: {
        eventCode: 'EVT-101',
        name: 'Rock Concert',
        venue: 'Madison Arena',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 99.5,
        seatsAvailable: 200,
      },
    };
    const { res, status, json } = createMockRes();

    await createEventController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 201);
    const body = (json as any).mock.calls[0].arguments[0];
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.eventCode, 'EVT-101');
    assert.strictEqual(body.data.seatsAvailable, 200);
  });

  test('returns 400 when required fields are missing', async () => {
    const fakePrisma = createFakePrisma();
    const req: any = {
      body: {
        eventCode: 'EVT-101',
        name: '',
        venue: 'Madison Arena',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 50,
        seatsAvailable: 100,
      },
    };
    const { res, status } = createMockRes();

    await createEventController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 400);
  });

  test('returns 400 when ticketPrice is negative', async () => {
    const fakePrisma = createFakePrisma();
    const req: any = {
      body: {
        eventCode: 'EVT-101',
        name: 'Rock Concert',
        venue: 'Madison Arena',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: -10,
        seatsAvailable: 100,
      },
    };
    const { res, status } = createMockRes();

    await createEventController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 400);
  });

  test('returns 400 when seatsAvailable is negative or non-integer', async () => {
    const fakePrisma = createFakePrisma();
    const req: any = {
      body: {
        eventCode: 'EVT-101',
        name: 'Rock Concert',
        venue: 'Madison Arena',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 50,
        seatsAvailable: 12.5,
      },
    };
    const { res, status } = createMockRes();

    await createEventController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 400);
  });

  test('returns 400 when dateTime is invalid', async () => {
    const fakePrisma = createFakePrisma();
    const req: any = {
      body: {
        eventCode: 'EVT-101',
        name: 'Rock Concert',
        venue: 'Madison Arena',
        category: 'concert',
        dateTime: 'not-a-date',
        ticketPrice: 50,
        seatsAvailable: 100,
      },
    };
    const { res, status } = createMockRes();

    await createEventController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 400);
  });

  test('returns 400 when dateTime is in the past', async () => {
    const fakePrisma = createFakePrisma();
    const pastDate = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const req: any = {
      body: {
        eventCode: 'EVT-101',
        name: 'Rock Concert',
        venue: 'Madison Arena',
        category: 'concert',
        dateTime: pastDate,
        ticketPrice: 50,
        seatsAvailable: 100,
      },
    };
    const { res, status, json } = createMockRes();

    await createEventController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 400);
    assert.match((json as any).mock.calls[0].arguments[0].message, /future|current time/i);
  });

  test('returns 409 when eventCode already exists', async () => {
    const fakePrisma = createFakePrisma({
      findUnique: mock.fn(async () => ({ id: 'existing-evt', eventCode: 'EVT-101' })),
    });
    const req: any = {
      body: {
        eventCode: 'EVT-101',
        name: 'Rock Concert',
        venue: 'Madison Arena',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 50,
        seatsAvailable: 100,
      },
    };
    const { res, status, json } = createMockRes();

    await createEventController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 409);
    assert.match((json as any).mock.calls[0].arguments[0].message, /event code/i);
  });
});

describe('getEventsController', () => {
  test('returns 200 with upcoming events and pagination metadata', async () => {
    const findManyMock = mock.fn(async () => [
      {
        id: 'evt-1',
        eventCode: 'EVT-101',
        name: 'Tech Conf',
        venue: 'Convention Center',
        category: 'conference',
        dateTime: new Date(futureDate),
        ticketPrice: 120,
        seatsAvailable: 50,
      },
    ]);
    const countMock = mock.fn(async () => 1);
    const fakePrisma = createFakePrisma({
      findMany: findManyMock,
      count: countMock,
    });
    const req: any = { query: { page: '1', limit: '10' } };
    const { res, status, json } = createMockRes();

    await getEventsController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 200);
    const body = (json as any).mock.calls[0].arguments[0];
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.events.length, 1);
    assert.strictEqual(body.data.pagination.total, 1);
    assert.strictEqual(body.data.pagination.page, 1);
    // Verify it queries upcoming events (dateTime >= now)
    const whereArg = ((findManyMock.mock.calls[0].arguments as any)[0]).where;
    assert.ok(whereArg.dateTime?.gte instanceof Date);
  });

  test('returns 400 when page or limit query params are invalid', async () => {
    const fakePrisma = createFakePrisma();
    const req: any = { query: { page: '0', limit: '-5' } };
    const { res, status } = createMockRes();

    await getEventsController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 400);
  });
});

describe('searchEventsController', () => {
  test('filters events by name, venue, category, date range, and price range', async () => {
    const findManyMock = mock.fn(async () => [
      {
        id: 'evt-2',
        eventCode: 'EVT-202',
        name: 'Jazz Night',
        venue: 'Blue Note',
        category: 'concert',
        dateTime: new Date(futureDate),
        ticketPrice: 75,
        seatsAvailable: 40,
      },
    ]);
    const countMock = mock.fn(async () => 1);
    const fakePrisma = createFakePrisma({
      findMany: findManyMock,
      count: countMock,
    });
    const req: any = {
      query: {
        name: 'Jazz',
        venue: 'Blue',
        category: 'concert',
        minPrice: '50',
        maxPrice: '100',
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      },
    };
    const { res, status, json } = createMockRes();

    await searchEventsController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 200);
    const body = (json as any).mock.calls[0].arguments[0];
    assert.strictEqual(body.data.events.length, 1);
    assert.strictEqual(body.data.events[0].eventCode, 'EVT-202');
    const whereArg = ((findManyMock.mock.calls[0].arguments as any)[0]).where;
    assert.deepStrictEqual(whereArg.name, { contains: 'Jazz', mode: 'insensitive' });
    assert.deepStrictEqual(whereArg.venue, { contains: 'Blue', mode: 'insensitive' });
    assert.deepStrictEqual(whereArg.category, { contains: 'concert', mode: 'insensitive' });
    assert.strictEqual(whereArg.ticketPrice.gte, 50);
    assert.strictEqual(whereArg.ticketPrice.lte, 100);
  });

  test('returns 400 when minPrice exceeds maxPrice', async () => {
    const fakePrisma = createFakePrisma();
    const req: any = { query: { minPrice: '200', maxPrice: '100' } };
    const { res, status } = createMockRes();

    await searchEventsController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 400);
  });

  test('returns 400 when startDate or endDate is invalid', async () => {
    const fakePrisma = createFakePrisma();
    const req: any = { query: { startDate: 'invalid-date' } };
    const { res, status } = createMockRes();

    await searchEventsController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 400);
  });
});

describe('updateEventController', () => {
  test('returns 200 with updated event on valid partial update', async () => {
    const fakePrisma = createFakePrisma({
      findUnique: mock.fn(async () => ({
        id: 'evt-1',
        eventCode: 'EVT-101',
        name: 'Old Name',
        venue: 'Old Venue',
        category: 'concert',
        dateTime: new Date(futureDate),
        ticketPrice: 50,
        seatsAvailable: 100,
      })),
      findFirst: mock.fn(async () => null),
      update: mock.fn(async ({ data }: any) => ({
        id: 'evt-1',
        eventCode: 'EVT-101',
        name: data.name,
        venue: 'Old Venue',
        category: 'concert',
        dateTime: new Date(futureDate),
        ticketPrice: data.ticketPrice,
        seatsAvailable: 100,
      })),
    });
    const req: any = {
      params: { id: 'evt-1' },
      body: { name: 'Updated Concert', ticketPrice: 80 },
    };
    const { res, status, json } = createMockRes();

    await updateEventController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 200);
    const body = (json as any).mock.calls[0].arguments[0];
    assert.strictEqual(body.data.name, 'Updated Concert');
    assert.strictEqual(body.data.ticketPrice, 80);
  });

  test('returns 404 when event does not exist', async () => {
    const fakePrisma = createFakePrisma({
      findUnique: mock.fn(async () => null),
    });
    const req: any = { params: { id: 'missing-id' }, body: { name: 'Updated' } };
    const { res, status } = createMockRes();

    await updateEventController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 404);
  });

  test('returns 409 when updating eventCode to one used by another event', async () => {
    const fakePrisma = createFakePrisma({
      findUnique: mock.fn(async () => ({ id: 'evt-1', eventCode: 'EVT-101' })),
      findFirst: mock.fn(async () => ({ id: 'evt-2', eventCode: 'EVT-999' })),
    });
    const req: any = { params: { id: 'evt-1' }, body: { eventCode: 'EVT-999' } };
    const { res, status, json } = createMockRes();

    await updateEventController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 409);
    assert.match((json as any).mock.calls[0].arguments[0].message, /event code/i);
  });

  test('returns 400 when updated ticketPrice is negative', async () => {
    const fakePrisma = createFakePrisma({
      findUnique: mock.fn(async () => ({ id: 'evt-1', eventCode: 'EVT-101' })),
    });
    const req: any = { params: { id: 'evt-1' }, body: { ticketPrice: -20 } };
    const { res, status } = createMockRes();

    await updateEventController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 400);
  });

  test('returns 400 when updated dateTime is in the past', async () => {
    const fakePrisma = createFakePrisma({
      findUnique: mock.fn(async () => ({ id: 'evt-1', eventCode: 'EVT-101' })),
    });
    const pastDate = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const req: any = { params: { id: 'evt-1' }, body: { dateTime: pastDate } };
    const { res, status, json } = createMockRes();

    await updateEventController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 400);
    assert.match((json as any).mock.calls[0].arguments[0].message, /future|current time/i);
  });
});

describe('deleteEventController', () => {
  test('returns 200 when event is deleted', async () => {
    const fakePrisma = createFakePrisma({
      findUnique: mock.fn(async () => ({ id: 'evt-1', eventCode: 'EVT-101' })),
      delete: mock.fn(async () => ({ id: 'evt-1' })),
    });
    const req: any = { params: { id: 'evt-1' } };
    const { res, status, json } = createMockRes();

    await deleteEventController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 200);
    assert.strictEqual((json as any).mock.calls[0].arguments[0].success, true);
  });

  test('returns 404 when event to delete does not exist', async () => {
    const fakePrisma = createFakePrisma({
      findUnique: mock.fn(async () => null),
    });
    const req: any = { params: { id: 'missing-id' } };
    const { res, status } = createMockRes();

    await deleteEventController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 404);
  });
});
