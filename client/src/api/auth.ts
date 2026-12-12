import axiosInstance from './axiosInstance';
import type { AuthResponse, User } from '../types/User';

export async function loginApi(email: string, password: string): Promise<AuthResponse> {
  const response = await axiosInstance.post('/api/auth/login', { email, password });
  return response.data.data;
}

export async function registerApi(
  name: string,
  email: string,
  password: string
): Promise<User> {
  const response = await axiosInstance.post('/api/auth/register', { name, email, password });
  return response.data.data;
}
