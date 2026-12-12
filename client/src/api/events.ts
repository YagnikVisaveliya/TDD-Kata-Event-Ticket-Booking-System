import axiosInstance from './axiosInstance';
import type {
  BookingItem,
  EventItem,
  EventPayload,
  EventSearchParams,
  EventsListResponse,
} from '../types/Event';

export async function getEvents(page = 1, limit = 9): Promise<EventsListResponse> {
  const response = await axiosInstance.get('/api/events', { params: { page, limit } });
  return response.data.data;
}

export async function searchEvents(params: EventSearchParams): Promise<EventsListResponse> {
  const cleanParams: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      cleanParams[key] = value;
    }
  }
  const response = await axiosInstance.get('/api/events/search', { params: cleanParams });
  return response.data.data;
}

export async function createEvent(payload: EventPayload): Promise<EventItem> {
  const response = await axiosInstance.post('/api/events', payload);
  return response.data.data;
}

export async function updateEvent(
  id: string,
  payload: Partial<EventPayload>
): Promise<EventItem> {
  const response = await axiosInstance.put(`/api/events/${id}`, payload);
  return response.data.data;
}

export async function deleteEvent(id: string): Promise<void> {
  await axiosInstance.delete(`/api/events/${id}`);
}

export async function bookEvent(id: string, tickets: number): Promise<BookingItem> {
  const response = await axiosInstance.post(`/api/events/${id}/book`, { tickets });
  return response.data.data;
}

export async function addSeats(id: string, seats: number): Promise<EventItem> {
  const response = await axiosInstance.post(`/api/events/${id}/add-seats`, { seats });
  return response.data.data;
}
