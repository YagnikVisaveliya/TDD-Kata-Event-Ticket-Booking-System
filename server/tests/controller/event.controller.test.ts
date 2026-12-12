import { describe, test, mock } from 'node:test';
import assert from 'node:assert';
import {
  createEventController,
  getEventsController,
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
    const whereArg = (findManyMock.mock.calls[0].arguments[0] as any).where;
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
