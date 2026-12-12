import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getMyBookings, cancelBooking } from '../../api/bookings';
import axiosInstance from '../../api/axiosInstance';

vi.mock('../../api/axiosInstance', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('Bookings API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getMyBookings fetches logged-in user bookings', async () => {
    (axiosInstance.get as any).mockResolvedValueOnce({
      data: { data: [{ id: 'b1', status: 'CONFIRMED' }] },
    });

    const bookings = await getMyBookings();
    expect(axiosInstance.get).toHaveBeenCalledWith('/api/bookings/me');
    expect(bookings).toHaveLength(1);
  });

  it('cancelBooking calls POST /api/bookings/:id/cancel', async () => {
    (axiosInstance.post as any).mockResolvedValueOnce({
      data: { data: { id: 'b1', status: 'CANCELLED' } },
    });

    const result = await cancelBooking('b1');
    expect(axiosInstance.post).toHaveBeenCalledWith('/api/bookings/b1/cancel');
    expect(result.status).toBe('CANCELLED');
  });
});
