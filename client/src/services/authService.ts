import { api } from './api';
import type { AuthPayload, User } from '../types/api';

export async function loginUser(email: string, password: string): Promise<AuthPayload> {
  const { data } = await api.post<{ success: true; data: AuthPayload }>('/auth/login', {
    email,
    password,
  });
  return data.data;
}

export async function registerUser(
  name: string,
  email: string,
  password: string
): Promise<AuthPayload> {
  const { data } = await api.post<{ success: true; data: AuthPayload }>('/auth/register', {
    name,
    email,
    password,
  });
  return data.data;
}

export async function fetchCurrentUser(): Promise<User> {
  const { data } = await api.get<{ success: true; data: { user: User } }>('/auth/me');
  return data.data.user;
}

