import { describe, test } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import { app } from '../src/app.js';

describe('Express Application', () => {
  test('GET /health returns 200 with status Good', async () => {
    const response = await request(app).get('/health');

    assert.strictEqual(response.status, 200);
    assert.deepStrictEqual(response.body, { status: 'Good' });
  });

  test('includes CORS headers and handles OPTIONS preflight', async () => {
    const response = await request(app).options('/health');

    assert.strictEqual(response.status, 204);
    assert.strictEqual(response.headers['access-control-allow-origin'], '*');
    assert.match(response.headers['access-control-allow-methods'], /GET/);
    assert.match(response.headers['access-control-allow-headers'], /Authorization/);
  });

  test('returns 404 JSON response for unknown routes', async () => {
    const response = await request(app).get('/api/unknown-route');

    assert.strictEqual(response.status, 404);
    assert.strictEqual(response.body.success, false);
    assert.strictEqual(response.body.message, 'Route not found');
    assert.strictEqual(response.body.data, null);
  });
});
