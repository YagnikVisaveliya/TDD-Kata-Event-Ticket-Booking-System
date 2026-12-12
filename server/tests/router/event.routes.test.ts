import { describe, test, before, after } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import { app } from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';

describe('Event routes', () => {
  let customerToken: string;
  let adminToken: string;
  let createdEventId: string;
  const customerEmail = 'event-customer-test@example.com';
  const adminEmail = 'event-admin-test@example.com';
  const testCodePrefix = 'RT-EVT-';

  before(async () => {
    await prisma.event.deleteMany({ where: { eventCode: { startsWith: testCodePrefix } } });
    await prisma.user.deleteMany({ where: { email: { in: [customerEmail, adminEmail] } } });

    await request(app).post('/api/auth/register').send({
      name: 'Event Customer',
      email: customerEmail,
      password: 'validPassword123',
    });
    const custLogin = await request(app).post('/api/auth/login').send({
      email: customerEmail,
      password: 'validPassword123',
    });
    customerToken = custLogin.body.data.token;

    await request(app).post('/api/auth/register').send({
      name: 'Event Admin',
      email: adminEmail,
      password: 'validPassword123',
    });
    await prisma.user.update({ where: { email: adminEmail }, data: { role: 'ADMIN' } });
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: adminEmail,
      password: 'validPassword123',
    });
    adminToken = adminLogin.body.data.token;
  });

  after(async () => {
    await prisma.event.deleteMany({ where: { eventCode: { startsWith: testCodePrefix } } });
    await prisma.user.deleteMany({ where: { email: { in: [customerEmail, adminEmail] } } });
    await prisma.$disconnect();
  });

  test('GET /api/events returns 401 when unauthenticated', async () => {
    const res = await request(app).get('/api/events');
    assert.strictEqual(res.status, 401);
  });

  test('POST /api/events creates an event for admin and rejects duplicate eventCode', async () => {
    const futureDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: `${testCodePrefix}001`,
        name: 'Symphony Gala',
        venue: 'Grand Hall',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 150,
        seatsAvailable: 100,
      });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.body.data.eventCode, `${testCodePrefix}001`);
    createdEventId = res.body.data.id;

    const dupRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: `${testCodePrefix}001`,
        name: 'Duplicate Event',
        venue: 'Other Hall',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 90,
        seatsAvailable: 50,
      });

    assert.strictEqual(dupRes.status, 409);
  });

  test('POST /api/events returns 403 for non-admin customer', async () => {
    const futureDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        eventCode: `${testCodePrefix}002`,
        name: 'Blocked Event',
        venue: 'Arena',
        category: 'sports',
        dateTime: futureDate,
        ticketPrice: 50,
        seatsAvailable: 30,
      });

    assert.strictEqual(res.status, 403);
  });

  test('GET /api/events returns upcoming events when authenticated', async () => {
    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${customerToken}`);

    assert.strictEqual(res.status, 200);
    assert.ok(Array.isArray(res.body.data.events));
    assert.ok(res.body.data.events.some((e: any) => e.id === createdEventId));
  });

  test('GET /api/events/search filters events by name and price range', async () => {
    const res = await request(app)
      .get('/api/events/search?name=Symphony&minPrice=100&maxPrice=200')
      .set('Authorization', `Bearer ${customerToken}`);

    assert.strictEqual(res.status, 200);
    assert.ok(res.body.data.events.some((e: any) => e.id === createdEventId));
  });

  test('PUT /api/events/:id updates event for admin and rejects non-admin', async () => {
    const forbiddenRes = await request(app)
      .put(`/api/events/${createdEventId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ name: 'Hacked' });
    assert.strictEqual(forbiddenRes.status, 403);

    const res = await request(app)
      .put(`/api/events/${createdEventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Symphony Gala VIP', ticketPrice: 175 });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.data.name, 'Symphony Gala VIP');
  });

  test('DELETE /api/events/:id deletes event for admin and rejects non-admin', async () => {
    const forbiddenRes = await request(app)
      .delete(`/api/events/${createdEventId}`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.strictEqual(forbiddenRes.status, 403);

    const res = await request(app)
      .delete(`/api/events/${createdEventId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
  });
});
