import type { Round, RoundSummary, Club, Insight, TrendStats, User } from '../types';

// The dashboard runs in the browser on the host, so it reaches the API at localhost.
const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new ApiError(res.status, err.detail ?? 'Request failed');
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  // Auth
  login: (username: string, password: string) => {
    const form = new URLSearchParams({ username, password });
    return fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      body: form,
    }).then(async (r) => {
      if (!r.ok) throw new ApiError(r.status, 'Invalid credentials');
      return r.json() as Promise<{ access_token: string }>;
    });
  },

  register: (username: string, email: string, password: string) =>
    request<User>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    }),

  // Rounds
  getRounds: (limit = 20, offset = 0) =>
    request<RoundSummary[]>(`/rounds/?limit=${limit}&offset=${offset}`),

  getRound: (id: number) =>
    request<Round>(`/rounds/${id}`),

  createRound: (data: unknown) =>
    request<Round>('/rounds/', { method: 'POST', body: JSON.stringify(data) }),

  deleteRound: (id: number) =>
    request<void>(`/rounds/${id}`, { method: 'DELETE' }),

  getTrends: (lastN = 10) =>
    request<TrendStats>(`/rounds/stats/trends?last_n=${lastN}`),

  // Insights
  analyzeRound: (roundId: number) =>
    request<Insight>(`/insights/${roundId}/analyze`, { method: 'POST' }),

  analyzeTrends: (lastN = 10) =>
    request<Insight>(`/insights/trend-analysis?last_n=${lastN}`, { method: 'POST' }),

  getInsightHistory: (roundId: number) =>
    request<Insight[]>(`/insights/${roundId}/history`),

  // Clubs
  getClubs: () => request<Club[]>('/clubs/'),
  createClub: (data: unknown) =>
    request<Club>('/clubs/', { method: 'POST', body: JSON.stringify(data) }),
  deleteClub: (id: number) =>
    request<void>(`/clubs/${id}`, { method: 'DELETE' }),
};
