import { describe, test, before, after } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import { app } from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';

describe('Booking routes', () => {
  let customerToken: string;
  let otherCustomerToken: string;
  let adminToken: string;
  let upcomingEventId: string;
  let pastEventId: string;
  let bookingId: string;

  const custEmail = 'booking-cust1@example.com';
  const otherEmail = 'booking-cust2@example.com';
  const adminEmail = 'booking-admin@example.com';
  const codePrefix = 'BK-RT-';

  before(async () => {
    await prisma.event.deleteMany({ where: { eventCode: { startsWith: codePrefix } } });
    await prisma.user.deleteMany({
      where: { email: { in: [custEmail, otherEmail, adminEmail] } },
    });

    for (const [name, email] of [
      ['Booking Cust 1', custEmail],
      ['Booking Cust 2', otherEmail],
      ['Booking Admin', adminEmail],
    ]) {
      await request(app).post('/api/auth/register').send({
        name,
        email,
        password: 'validPassword123',
      });
    }

    await prisma.user.update({ where: { email: adminEmail }, data: { role: 'ADMIN' } });

    customerToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: custEmail, password: 'validPassword123' })
    ).body.data.token;

    otherCustomerToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: otherEmail, password: 'validPassword123' })
    ).body.data.token;

    adminToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: adminEmail, password: 'validPassword123' })
    ).body.data.token;

    const futureDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);

    const upcomingEvent = await prisma.event.create({
      data: {
        eventCode: `${codePrefix}FUT`,
        name: 'Future Tech Summit',
        venue: 'Expo Center',
        category: 'conference',
        dateTime: futureDate,
        ticketPrice: 100,
        seatsAvailable: 10,
      },
    });
    upcomingEventId = upcomingEvent.id;

    const pastEvent = await prisma.event.create({
      data: {
        eventCode: `${codePrefix}PST`,
        name: 'Past Summit',
        venue: 'Old Expo',
        category: 'conference',
        dateTime: pastDate,
        ticketPrice: 50,
        seatsAvailable: 10,
      },
    });
    pastEventId = pastEvent.id;
  });

  after(async () => {
    await prisma.event.deleteMany({ where: { eventCode: { startsWith: codePrefix } } });
    await prisma.user.deleteMany({
      where: { email: { in: [custEmail, otherEmail, adminEmail] } },
    });
    await prisma.$disconnect();
  });

  test('POST /api/events/:id/book books tickets and decrements seatsAvailable', async () => {
    const res = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ tickets: 3 });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.body.data.tickets, 3);
    assert.strictEqual(Number(res.body.data.totalPrice), 300);
    assert.strictEqual(res.body.data.status, 'CONFIRMED');
    bookingId = res.body.data.id;

    const updatedEvent = await prisma.event.findUnique({ where: { id: upcomingEventId } });
    assert.strictEqual(updatedEvent?.seatsAvailable, 7);
  });

  test('POST /api/events/:id/book rejects excess tickets without changing seatsAvailable', async () => {
    const res = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ tickets: 20 });

    assert.strictEqual(res.status, 400);

    const updatedEvent = await prisma.event.findUnique({ where: { id: upcomingEventId } });
    assert.strictEqual(updatedEvent?.seatsAvailable, 7);
  });

  test('POST /api/events/:id/book rejects past events', async () => {
    const res = await request(app)
      .post(`/api/events/${pastEventId}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ tickets: 1 });

    assert.strictEqual(res.status, 400);
  });

  test('POST /api/events/:id/add-seats adds seats for admin and returns 403 for customer', async () => {
    const forbidden = await request(app)
      .post(`/api/events/${upcomingEventId}/add-seats`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ seats: 10 });
    assert.strictEqual(forbidden.status, 403);

    const res = await request(app)
      .post(`/api/events/${upcomingEventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 10 });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.data.seatsAvailable, 17);
  });

  test('GET /api/bookings/me returns only logged-in user bookings', async () => {
    const res = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${customerToken}`);

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.data.length, 1);
    assert.strictEqual(res.body.data[0].id, bookingId);

    const otherRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${otherCustomerToken}`);

    assert.strictEqual(otherRes.status, 200);
    assert.strictEqual(otherRes.body.data.length, 0);
  });

  test('POST /api/bookings/:id/cancel enforces owner, restores seats, and blocks double cancel', async () => {
    const otherCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${otherCustomerToken}`);
    assert.strictEqual(otherCancel.status, 403);

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.strictEqual(cancelRes.status, 200);
    assert.strictEqual(cancelRes.body.data.status, 'CANCELLED');

    const updatedEvent = await prisma.event.findUnique({ where: { id: upcomingEventId } });
    assert.strictEqual(updatedEvent?.seatsAvailable, 20);

    const doubleCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.strictEqual(doubleCancel.status, 400);
  });
});
