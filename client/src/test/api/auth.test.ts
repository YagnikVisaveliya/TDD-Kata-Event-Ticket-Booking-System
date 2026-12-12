import { describe, it, expect, vi, beforeEach } from 'vitest';
import { loginApi, registerApi } from '../../api/auth';
import axiosInstance from '../../api/axiosInstance';

vi.mock('../../api/axiosInstance', () => ({
  default: {
    post: vi.fn(),
  },
}));

describe('Auth API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loginApi sends credentials to /api/auth/login and returns token & user', async () => {
    const mockData = {
      data: {
        success: true,
        message: 'Login successful',
        data: {
          token: 'jwt-token',
          user: { id: 'u-1', name: 'Alice', email: 'alice@example.com', role: 'CUSTOMER' },
        },
      },
    };
    (axiosInstance.post as any).mockResolvedValueOnce(mockData);

    const result = await loginApi('alice@example.com', 'password123');

    expect(axiosInstance.post).toHaveBeenCalledWith('/api/auth/login', {
      email: 'alice@example.com',
      password: 'password123',
    });
    expect(result.token).toBe('jwt-token');
    expect(result.user.email).toBe('alice@example.com');
  });

  it('registerApi sends user data to /api/auth/register and returns created user', async () => {
    const mockData = {
      data: {
        success: true,
        message: 'User registered successfully',
        data: { id: 'u-1', name: 'Alice', email: 'alice@example.com', role: 'CUSTOMER' },
      },
    };
    (axiosInstance.post as any).mockResolvedValueOnce(mockData);

    const result = await registerApi('Alice', 'alice@example.com', 'password123');

    expect(axiosInstance.post).toHaveBeenCalledWith('/api/auth/register', {
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    });
    expect(result.email).toBe('alice@example.com');
  });
});
