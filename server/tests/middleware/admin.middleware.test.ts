import { describe, test, mock } from 'node:test';
import assert from 'node:assert';
import { adminMiddleware } from '../../src/middleware/admin.middleware.js';

function createMockRes() {
  const json = mock.fn();
  const status = mock.fn(() => ({ json }));
  const res: any = { status };
  return { res, status, json };
}

describe('adminMiddleware', () => {
  test('returns 403 when user is missing from request', () => {
    const req: any = {};
    const { res, status } = createMockRes();
    const next = mock.fn();

    adminMiddleware(req, res, next);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 403);
    assert.strictEqual(next.mock.calls.length, 0);
  });

  test('returns 403 when user role is not ADMIN', () => {
    const req: any = { user: { id: 'user-1', role: 'CUSTOMER' } };
    const { res, status, json } = createMockRes();
    const next = mock.fn();

    adminMiddleware(req, res, next);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 403);
    assert.match((json as any).mock.calls[0].arguments[0].message, /admin/i);
    assert.strictEqual(next.mock.calls.length, 0);
  });

  test('calls next when user role is ADMIN', () => {
    const req: any = { user: { id: 'admin-1', role: 'ADMIN' } };
    const { res } = createMockRes();
    const next = mock.fn();

    adminMiddleware(req, res, next);

    assert.strictEqual(next.mock.calls.length, 1);
  });
});
