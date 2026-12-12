import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import MyBookingsPage from '../../pages/MyBookingsPage';
import { useAuth } from '../../context/AuthContext';
import * as bookingsApi from '../../api/bookings';

vi.mock('../../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../../api/bookings', () => ({
  getMyBookings: vi.fn(),
  cancelBooking: vi.fn(),
}));

const futureIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

describe('MyBookingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useAuth as any).mockReturnValue({
      user: { id: 'u-1', name: 'Alice', email: 'alice@example.com', role: 'CUSTOMER' },
      logout: vi.fn(),
    });
  });

  it('lists bookings and shows Cancel button only on cancellable upcoming confirmed bookings', async () => {
    (bookingsApi.getMyBookings as any)
      .mockResolvedValueOnce([
        {
          id: 'bkg-1',
          userId: 'u-1',
          eventId: 'evt-1',
          tickets: 2,
          totalPrice: 180,
          bookedAt: new Date().toISOString(),
          status: 'CONFIRMED',
          event: {
            id: 'evt-1',
            eventCode: 'EVT-1',
            name: 'Upcoming Concert',
            venue: 'Arena',
            category: 'concert',
            dateTime: futureIso,
            ticketPrice: 90,
            seatsAvailable: 20,
          },
        },
        {
          id: 'bkg-2',
          userId: 'u-1',
          eventId: 'evt-2',
          tickets: 1,
          totalPrice: 50,
          bookedAt: new Date().toISOString(),
          status: 'CANCELLED',
          event: {
            id: 'evt-2',
            eventCode: 'EVT-2',
            name: 'Cancelled Show',
            venue: 'Theater',
            category: 'theatre',
            dateTime: futureIso,
            ticketPrice: 50,
            seatsAvailable: 10,
          },
        },
        {
          id: 'bkg-3',
          userId: 'u-1',
          eventId: 'evt-3',
          tickets: 1,
          totalPrice: 60,
          bookedAt: new Date().toISOString(),
          status: 'CONFIRMED',
          event: {
            id: 'evt-3',
            eventCode: 'EVT-3',
            name: 'Past Conference',
            venue: 'Hall',
            category: 'conference',
            dateTime: pastIso,
            ticketPrice: 60,
            seatsAvailable: 0,
          },
        },
      ])
      .mockResolvedValueOnce([]);

    (bookingsApi.cancelBooking as any).mockResolvedValueOnce({
      id: 'bkg-1',
      status: 'CANCELLED',
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <MyBookingsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Upcoming Concert')).toBeInTheDocument();
      expect(screen.getByText('Cancelled Show')).toBeInTheDocument();
      expect(screen.getByText('Past Conference')).toBeInTheDocument();
    });

    const cancelButtons = screen.getAllByRole('button', { name: /^cancel booking$/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);
    await waitFor(() => {
      expect(bookingsApi.cancelBooking).toHaveBeenCalledWith('bkg-1');
    });
  });
});
