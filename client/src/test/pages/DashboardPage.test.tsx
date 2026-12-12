import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DashboardPage from '../../pages/DashboardPage';
import { useAuth } from '../../context/AuthContext';
import * as eventsApi from '../../api/events';

vi.mock('../../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../../api/events', () => ({
  getEvents: vi.fn(),
  searchEvents: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
  bookEvent: vi.fn(),
  addSeats: vi.fn(),
}));

const futureIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (eventsApi.getEvents as any).mockResolvedValue({
      events: [
        {
          id: 'evt-1',
          eventCode: 'EVT-101',
          name: 'Autumn Jazz Gala',
          venue: 'Symphony Hall',
          category: 'concert',
          dateTime: futureIso,
          ticketPrice: 90,
          seatsAvailable: 50,
        },
      ],
      pagination: { total: 1, page: 1, limit: 9, totalPages: 1 },
    });
  });

  it('displays upcoming events for customer and hides Add Event button', async () => {
    (useAuth as any).mockReturnValue({
      user: { id: 'u-1', name: 'Alice', email: 'alice@example.com', role: 'CUSTOMER' },
      logout: vi.fn(),
    });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Autumn Jazz Gala')).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: /\+ add event/i })).not.toBeInTheDocument();
  });

  it('displays Add Event button for ADMIN users', async () => {
    (useAuth as any).mockReturnValue({
      user: { id: 'a-1', name: 'Admin', email: 'admin@example.com', role: 'ADMIN' },
      logout: vi.fn(),
    });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Autumn Jazz Gala')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /\+ add event/i })).toBeInTheDocument();
  });
});
