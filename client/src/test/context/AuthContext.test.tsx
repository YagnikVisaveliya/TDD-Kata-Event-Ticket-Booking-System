import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Cookies from 'js-cookie';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import * as authApi from '../../api/auth';

vi.mock('../../api/auth', () => ({
  loginApi: vi.fn(),
  registerApi: vi.fn(),
}));

function TestConsumer() {
  const { user, isAuthenticated, login, register, logout } = useAuth();
  return (
    <div>
      <span data-testid="auth-status">{isAuthenticated ? 'authenticated' : 'anonymous'}</span>
      <span data-testid="user-email">{user?.email ?? 'none'}</span>
      <button onClick={() => login('alice@example.com', 'password123')}>Login</button>
      <button onClick={() => register('Alice', 'alice@example.com', 'password123')}>
        Register
      </button>
      <button onClick={logout}>Logout</button>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Cookies.remove('token');
    Cookies.remove('user');
  });

  it('starts unauthenticated when no cookies are stored', () => {
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    expect(screen.getByTestId('auth-status')).toHaveTextContent('anonymous');
    expect(screen.getByTestId('user-email')).toHaveTextContent('none');
  });

  it('logs in user, persists cookies, and clears on logout', async () => {
    (authApi.loginApi as any).mockResolvedValueOnce({
      token: 'jwt-123',
      user: { id: 'u-1', name: 'Alice', email: 'alice@example.com', role: 'CUSTOMER' },
    });

    const user = userEvent.setup();
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Login' }));

    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated');
      expect(screen.getByTestId('user-email')).toHaveTextContent('alice@example.com');
    });

    expect(Cookies.get('token')).toBe('jwt-123');

    await user.click(screen.getByRole('button', { name: 'Logout' }));

    expect(screen.getByTestId('auth-status')).toHaveTextContent('anonymous');
    expect(Cookies.get('token')).toBeUndefined();
  });

  it('calls registerApi on register', async () => {
    (authApi.registerApi as any).mockResolvedValueOnce({
      id: 'u-1',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'CUSTOMER',
    });

    const user = userEvent.setup();
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Register' }));

    await waitFor(() => {
      expect(authApi.registerApi).toHaveBeenCalledWith('Alice', 'alice@example.com', 'password123');
    });
  });
});
