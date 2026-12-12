import { describe, test, mock } from 'node:test';
import assert from 'node:assert';
import bcrypt from 'bcrypt';
import { registerController, loginController } from '../../src/controllers/auth.controller.js';

function createMockRes() {
  const json = mock.fn();
  const status = mock.fn(() => ({ json }));
  const res: any = { status };
  return { res, status, json };
}

function createFakePrisma(overrides: any = {}) {
  return {
    user: {
      findUnique: mock.fn(async () => null),
      create: mock.fn(async ({ data }: any) => ({
        id: 'user-1',
        name: data.name,
        email: data.email,
        role: 'CUSTOMER',
        createdAt: new Date(),
        updatedAt: new Date(),
      })),
      ...overrides,
    },
  };
}

describe('registerController', () => {
  test('returns 201 with user details (excluding password) on valid input', async () => {
    const fakePrisma = createFakePrisma();
    const req: any = {
      body: { name: 'Alice', email: 'alice@example.com', password: 'password123' },
    };
    const { res, status, json } = createMockRes();

    await registerController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 201);
    const body = (json as any).mock.calls[0].arguments[0];
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.email, 'alice@example.com');
    assert.strictEqual(body.data.password, undefined);
  });

  test('returns 400 when name is missing or empty', async () => {
    const fakePrisma = createFakePrisma();
    const req: any = {
      body: { name: '  ', email: 'alice@example.com', password: 'password123' },
    };
    const { res, status, json } = createMockRes();

    await registerController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 400);
    assert.strictEqual((json as any).mock.calls[0].arguments[0].success, false);
  });

  test('returns 400 when email format is invalid', async () => {
    const fakePrisma = createFakePrisma();
    const req: any = {
      body: { name: 'Alice', email: 'not-an-email', password: 'password123' },
    };
    const { res, status } = createMockRes();

    await registerController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 400);
  });

  test('returns 400 when password is shorter than 8 characters', async () => {
    const fakePrisma = createFakePrisma();
    const req: any = {
      body: { name: 'Alice', email: 'alice@example.com', password: 'short' },
    };
    const { res, status } = createMockRes();

    await registerController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 400);
  });

  test('returns 409 when email is already registered', async () => {
    const fakePrisma = createFakePrisma({
      findUnique: mock.fn(async () => ({ id: 'existing-1', email: 'alice@example.com' })),
    });
    const req: any = {
      body: { name: 'Alice', email: 'alice@example.com', password: 'password123' },
    };
    const { res, status, json } = createMockRes();

    await registerController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 409);
    assert.match((json as any).mock.calls[0].arguments[0].message, /already/i);
  });
});

describe('loginController', () => {
  test('returns 200 with JWT token and user info on valid credentials', async () => {
    process.env.JWT_SECRET = 'test-secret';
    const hashedPassword = await bcrypt.hash('password123', 10);
    const fakePrisma = createFakePrisma({
      findUnique: mock.fn(async () => ({
        id: 'user-1',
        name: 'Alice',
        email: 'alice@example.com',
        password: hashedPassword,
        role: 'CUSTOMER',
      })),
    });
    const req: any = {
      body: { email: 'alice@example.com', password: 'password123' },
    };
    const { res, status, json } = createMockRes();

    await loginController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 200);
    const body = (json as any).mock.calls[0].arguments[0];
    assert.strictEqual(body.success, true);
    assert.ok(body.data.token);
    assert.strictEqual(body.data.user.email, 'alice@example.com');
    assert.strictEqual(body.data.user.password, undefined);
  });

  test('returns 400 when email or password is missing', async () => {
    const fakePrisma = createFakePrisma();
    const req: any = { body: { email: 'alice@example.com' } };
    const { res, status } = createMockRes();

    await loginController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 400);
  });

  test('returns 401 when user does not exist', async () => {
    const fakePrisma = createFakePrisma({
      findUnique: mock.fn(async () => null),
    });
    const req: any = {
      body: { email: 'missing@example.com', password: 'password123' },
    };
    const { res, status } = createMockRes();

    await loginController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 401);
  });

  test('returns 401 when password is incorrect', async () => {
    const hashedPassword = await bcrypt.hash('password123', 10);
    const fakePrisma = createFakePrisma({
      findUnique: mock.fn(async () => ({
        id: 'user-1',
        name: 'Alice',
        email: 'alice@example.com',
        password: hashedPassword,
        role: 'CUSTOMER',
      })),
    });
    const req: any = {
      body: { email: 'alice@example.com', password: 'wrongpassword' },
    };
    const { res, status } = createMockRes();

    await loginController(fakePrisma as any)(req, res);

    assert.strictEqual((status as any).mock.calls[0].arguments[0], 401);
  });
});
