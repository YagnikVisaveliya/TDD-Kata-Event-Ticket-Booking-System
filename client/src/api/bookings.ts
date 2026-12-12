import axiosInstance from './axiosInstance';
import type { BookingItem } from '../types/Event';

export async function getMyBookings(): Promise<BookingItem[]> {
  const response = await axiosInstance.get('/api/bookings/me');
  return response.data.data;
}

export async function cancelBooking(id: string): Promise<BookingItem> {
  const response = await axiosInstance.post(`/api/bookings/${id}/cancel`);
  return response.data.data;
}
