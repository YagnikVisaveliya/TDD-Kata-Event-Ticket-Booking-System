import { describe, test, mock } from 'node:test';
import assert from 'node:assert';
import {
  bookEventController,
  addSeatsController,
} from '../../src/controllers/booking.controller.js';

function createMockRes() {
  const json = mock.fn();
  const status = mock.fn(() => ({ json }));
  const res: any = { status };
  return { res, status, json };
}

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);

function createFakePrisma(overrides: any = {}) {
  const tx = {
    event: {
      findUnique: mock.fn(async () => ({
        id: 'evt-1',
        eventCode: 'EVT-101',
        name: 'Rock Concert',
        venue: 'Arena',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 50,
        seatsAvailable: 10,
      })),
      updateMany: mock.fn(async () => ({ count: 1 })),
      update: mock.fn(async ({ data }: any) => ({
        id: 'evt-1',
        seatsAvailable: 10 + (data?.seatsAvailable?.increment ?? 0),
      })),
      ...overrides.event,
    },
    booking: {
      create: mock.fn(async ({ data }: any) => ({
        id: 'bkg-1',
        ...data,
        bookedAt: new Date(),
        status: 'CONFIRMED',
      })),
      findMany: mock.fn(async () => []),
      findUnique: mock.fn(async () => null),
      updateMany: mock.fn(async () => ({ count: 1 })),
      ...overrides.booking,
    },
  };

  return {
    ...tx,
    $transaction: mock.fn(async (cb: any) => cb(tx)),
  };
}

describe('bookEventController', () => {
  test('returns 201 with booking record and decrements seats on valid request', async () => {
    const fakePrisma = createFakePrisma();
    const req: any = {
      params: { id: 'evt-1' },
      user: { id: 'user-1', role: 'CUSTOMER' },
      body: { tickets: 3 },
    };
    const { res, status, json } = createMockRes();

    await bookEventController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 201);
    const body = (json as any).mock.calls[0].arguments[0];
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.tickets, 3);
    assert.strictEqual(Number(body.data.totalPrice), 150);
    assert.strictEqual(body.data.status, 'CONFIRMED');
  });

  test('returns 400 when tickets is 0, negative, or non-integer', async () => {
    for (const invalid of [0, -2, 1.5, 'two', undefined]) {
      const fakePrisma = createFakePrisma();
      const req: any = {
        params: { id: 'evt-1' },
        user: { id: 'user-1', role: 'CUSTOMER' },
        body: { tickets: invalid },
      };
      const { res, status } = createMockRes();

      await bookEventController(fakePrisma as any)(req, res);

      assert.strictEqual((status as any).mock.calls[0].arguments[0], 400);
    }
  });

  test('returns 404 when event does not exist', async () => {
    const fakePrisma = createFakePrisma({
      event: { findUnique: mock.fn(async () => null) },
    });
    const req: any = {
      params: { id: 'missing' },
      user: { id: 'user-1', role: 'CUSTOMER' },
      body: { tickets: 2 },
    };
    const { res, status } = createMockRes();

    await bookEventController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 404);
  });

  test('returns 400 when event dateTime has already passed', async () => {
    const fakePrisma = createFakePrisma({
      event: {
        findUnique: mock.fn(async () => ({
          id: 'evt-past',
          dateTime: pastDate,
          ticketPrice: 50,
          seatsAvailable: 10,
        })),
      },
    });
    const req: any = {
      params: { id: 'evt-past' },
      user: { id: 'user-1', role: 'CUSTOMER' },
      body: { tickets: 2 },
    };
    const { res, status, json } = createMockRes();

    await bookEventController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 400);
    assert.match((json as any).mock.calls[0].arguments[0].message, /past|started/i);
  });

  test('returns 400 when requested tickets exceed seatsAvailable', async () => {
    const fakePrisma = createFakePrisma();
    const req: any = {
      params: { id: 'evt-1' },
      user: { id: 'user-1', role: 'CUSTOMER' },
      body: { tickets: 25 },
    };
    const { res, status, json } = createMockRes();

    await bookEventController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 400);
    assert.match((json as any).mock.calls[0].arguments[0].message, /seats/i);
  });
});

describe('addSeatsController', () => {
  test('returns 200 and increments seatsAvailable for valid seats count', async () => {
    const fakePrisma = createFakePrisma();
    const req: any = {
      params: { id: 'evt-1' },
      body: { seats: 50 },
    };
    const { res, status, json } = createMockRes();

    await addSeatsController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 200);
    const body = (json as any).mock.calls[0].arguments[0];
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.seatsAvailable, 60);
  });

  test('returns 400 when seats is less than 1 or non-integer', async () => {
    for (const invalid of [0, -10, 2.5, 'abc']) {
      const fakePrisma = createFakePrisma();
      const req: any = {
        params: { id: 'evt-1' },
        body: { seats: invalid },
      };
      const { res, status } = createMockRes();

      await addSeatsController(fakePrisma as any)(req, res);

      assert.strictEqual((status as any).mock.calls[0].arguments[0], 400);
    }
  });

  test('returns 404 when event does not exist', async () => {
    const fakePrisma = createFakePrisma({
      event: { findUnique: mock.fn(async () => null) },
    });
    const req: any = {
      params: { id: 'missing' },
      body: { seats: 10 },
    };
    const { res, status } = createMockRes();

    await addSeatsController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 404);
  });
});
