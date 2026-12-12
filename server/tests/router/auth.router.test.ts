import { describe, test, before, after } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import { app } from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';

describe('Auth routes', () => {
  const testEmail = 'auth-router-test@example.com';

  before(async () => {
    await prisma.user.deleteMany({ where: { email: testEmail } });
  });

  after(async () => {
    await prisma.user.deleteMany({ where: { email: testEmail } });
    await prisma.$disconnect();
  });

  test('POST /api/auth/register creates a new user and returns 201', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Auth Router Test',
      email: testEmail,
      password: 'validPassword123',
    });

    assert.strictEqual(response.status, 201);
    assert.strictEqual(response.body.success, true);
    assert.strictEqual(response.body.data.email, testEmail);
    assert.strictEqual(response.body.data.role, 'CUSTOMER');
  });

  test('POST /api/auth/register returns 409 for duplicate email', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Auth Router Test',
      email: testEmail,
      password: 'validPassword123',
    });

    assert.strictEqual(response.status, 409);
    assert.strictEqual(response.body.success, false);
  });

  test('POST /api/auth/login authenticates user and returns JWT token', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'validPassword123',
    });

    assert.strictEqual(response.status, 200);
    assert.strictEqual(response.body.success, true);
    assert.ok(response.body.data.token);
    assert.strictEqual(response.body.data.user.email, testEmail);
  });

  test('POST /api/auth/login returns 401 for wrong password', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'wrongPassword123',
    });

    assert.strictEqual(response.status, 401);
    assert.strictEqual(response.body.success, false);
  });
});
