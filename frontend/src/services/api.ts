import type {
  BookingItem,
  CreateEventPayload,
  EventItem,
  SearchEventFilters,
  UpdateEventPayload,
  User
} from '../types/api';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let onUnauthorizedCallback: (() => void) | null = null;

export function setOnUnauthorized(cb: (() => void) | null) {
  onUnauthorizedCallback = cb;
}

function getToken(): string | null {
  return localStorage.getItem('converge_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers
    });
  } catch {
    throw new ApiClientError(0, 'NETWORK_ERROR', 'Unable to connect to the server. Please check your connection.');
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const code = data?.error?.code || 'REQUEST_FAILED';
    const message = data?.error?.message || 'Something went wrong.';
    if (response.status === 401 && !path.startsWith('/auth/')) {
      onUnauthorizedCallback?.();
    }
    throw new ApiClientError(response.status, code, message);
  }

  return data as T;
}

export const api = {
  auth: {
    register: (payload: { name: string; email: string; password: string }) =>
      request<{ user: User; token: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload)
      }),
    login: (payload: { email: string; password: string }) =>
      request<{ user: User; token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload)
      })
  },
  events: {
    list: () => request<{ events: EventItem[] }>('/events'),
    listAdmin: () => request<{ events: EventItem[] }>('/events/admin/all'),
    getById: (id: string) => request<{ event: EventItem }>(`/events/${id}`),
    search: (filters: SearchEventFilters) => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params.set(key, value);
        }
      });
      const qs = params.toString();
      return request<{ events: EventItem[] }>(`/events/search${qs ? `?${qs}` : ''}`);
    },
    create: (payload: CreateEventPayload) =>
      request<{ event: EventItem }>('/events', {
        method: 'POST',
        body: JSON.stringify(payload)
      }),
    update: (id: string, payload: UpdateEventPayload) =>
      request<{ event: EventItem }>(`/events/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      }),
    delete: (id: string) =>
      request<{ message: string }>(`/events/${id}`, {
        method: 'DELETE'
      }),
    book: (id: string, tickets: number) =>
      request<{ booking: BookingItem }>(`/events/${id}/book`, {
        method: 'POST',
        body: JSON.stringify({ tickets })
      }),
    addSeats: (id: string, seats: number) =>
      request<{ event: EventItem }>(`/events/${id}/add-seats`, {
        method: 'POST',
        body: JSON.stringify({ seats })
      })
  },
  bookings: {
    me: () => request<{ bookings: BookingItem[] }>('/bookings/me'),
    cancel: (id: string) =>
      request<{ booking: BookingItem }>(`/bookings/${id}/cancel`, {
        method: 'POST'
      })
  }
};
