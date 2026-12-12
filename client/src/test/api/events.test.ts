import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getEvents,
  searchEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  bookEvent,
  addSeats,
} from '../../api/events';
import axiosInstance from '../../api/axiosInstance';

vi.mock('../../api/axiosInstance', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('Events API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getEvents fetches paginated upcoming events', async () => {
    (axiosInstance.get as any).mockResolvedValueOnce({
      data: {
        data: {
          events: [{ id: 'evt-1', name: 'Concert' }],
          pagination: { total: 1, page: 1, limit: 9, totalPages: 1 },
        },
      },
    });

    const result = await getEvents(1, 9);
    expect(axiosInstance.get).toHaveBeenCalledWith('/api/events', {
      params: { page: 1, limit: 9 },
    });
    expect(result.events).toHaveLength(1);
  });

  it('searchEvents sends non-empty filter query params to /api/events/search', async () => {
    (axiosInstance.get as any).mockResolvedValueOnce({
      data: {
        data: {
          events: [],
          pagination: { total: 0, page: 1, limit: 9, totalPages: 1 },
        },
      },
    });

    await searchEvents({ name: 'Jazz', venue: '', category: 'concert', minPrice: '20' });
    expect(axiosInstance.get).toHaveBeenCalledWith('/api/events/search', {
      params: { name: 'Jazz', category: 'concert', minPrice: '20' },
    });
  });

  it('createEvent, updateEvent, and deleteEvent call admin endpoints', async () => {
    const payload = {
      eventCode: 'EVT-1',
      name: 'Rock',
      venue: 'Arena',
      category: 'concert',
      dateTime: '2026-12-25T20:00:00Z',
      ticketPrice: 50,
      seatsAvailable: 100,
    };
    (axiosInstance.post as any).mockResolvedValueOnce({ data: { data: { id: 'e1', ...payload } } });
    (axiosInstance.put as any).mockResolvedValueOnce({ data: { data: { id: 'e1', ...payload } } });
    (axiosInstance.delete as any).mockResolvedValueOnce({ data: { success: true } });

    await createEvent(payload);
    expect(axiosInstance.post).toHaveBeenCalledWith('/api/events', payload);

    await updateEvent('e1', { name: 'Updated' });
    expect(axiosInstance.put).toHaveBeenCalledWith('/api/events/e1', { name: 'Updated' });

    await deleteEvent('e1');
    expect(axiosInstance.delete).toHaveBeenCalledWith('/api/events/e1');
  });

  it('bookEvent and addSeats call booking/seat endpoints', async () => {
    (axiosInstance.post as any)
      .mockResolvedValueOnce({ data: { data: { id: 'b1', tickets: 2 } } })
      .mockResolvedValueOnce({ data: { data: { id: 'e1', seatsAvailable: 150 } } });

    const booking = await bookEvent('e1', 2);
    expect(axiosInstance.post).toHaveBeenCalledWith('/api/events/e1/book', { tickets: 2 });
    expect(booking.tickets).toBe(2);

    const updated = await addSeats('e1', 50);
    expect(axiosInstance.post).toHaveBeenCalledWith('/api/events/e1/add-seats', { seats: 50 });
    expect(updated.seatsAvailable).toBe(150);
  });
});
