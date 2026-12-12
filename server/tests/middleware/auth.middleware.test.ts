import { describe, test, mock } from 'node:test';
import assert from 'node:assert';
import jwt from 'jsonwebtoken';
import { authMiddleware } from '../../src/middleware/auth.middleware.js';

function createMockRes() {
  const json = mock.fn();
  const status = mock.fn(() => ({ json }));
  const res: any = { status };
  return { res, status, json };
}

describe('authMiddleware', () => {
  test('returns 401 when Authorization header is missing', () => {
    const req: any = { headers: {} };
    const { res, status } = createMockRes();
    const next = mock.fn();

    authMiddleware(req, res, next);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 401);
    assert.strictEqual(next.mock.calls.length, 0);
  });

  test('returns 401 when token does not start with Bearer', () => {
    const req: any = { headers: { authorization: 'Basic abc' } };
    const { res, status } = createMockRes();
    const next = mock.fn();

    authMiddleware(req, res, next);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 401);
    assert.strictEqual(next.mock.calls.length, 0);
  });

  test('returns 401 when token is invalid or expired', () => {
    process.env.JWT_SECRET = 'test-secret';
    const req: any = { headers: { authorization: 'Bearer invalid.jwt.token' } };
    const { res, status } = createMockRes();
    const next = mock.fn();

    authMiddleware(req, res, next);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 401);
    assert.strictEqual(next.mock.calls.length, 0);
  });

  test('attaches user payload and calls next on valid Bearer token', () => {
    process.env.JWT_SECRET = 'test-secret';
    const token = jwt.sign({ id: 'user-1', role: 'CUSTOMER' }, 'test-secret');
    const req: any = { headers: { authorization: `Bearer ${token}` } };
    const { res } = createMockRes();
    const next = mock.fn();

    authMiddleware(req, res, next);

    assert.strictEqual(next.mock.calls.length, 1);
    assert.deepStrictEqual(req.user, { id: 'user-1', role: 'CUSTOMER' });
  });
});
