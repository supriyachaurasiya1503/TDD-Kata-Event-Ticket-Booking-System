import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../contexts/AuthContext';
import { ToastProvider } from '../contexts/ToastContext';
import { EventCard } from '../components/EventCard';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import type { EventItem } from '../types/api';

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <MemoryRouter>{ui}</MemoryRouter>
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

describe('Converge Frontend Components', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders LoginPage with validation and demo account helper buttons', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    expect(screen.getByRole('heading', { name: /sign in to converge/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/please enter a valid email address/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /fill customer demo/i }));
    expect(screen.getByLabelText(/email address/i)).toHaveValue('alex@converge.app');
  });

  it('renders RegisterPage and validates password mismatch', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />);

    await user.type(screen.getByLabelText(/full name/i), 'Test User');
    await user.type(screen.getByLabelText(/email address/i), 'test@converge.app');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123!');
    await user.type(screen.getByLabelText(/confirm password/i), 'Different123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
  });

  it('disables Book button on EventCard when sold out or started, and enables for upcoming', () => {
    const upcomingEvent: EventItem = {
      id: '1',
      eventCode: 'NEON-2026',
      name: 'Neon Nights',
      description: 'Live concert',
      venue: 'Arena',
      category: 'Concert',
      dateTime: new Date(Date.now() + 86400000).toISOString(),
      ticketPrice: 49.99,
      seatsAvailable: 50,
      totalCapacity: 100,
      imageUrl: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const soldOutEvent: EventItem = { ...upcomingEvent, id: '2', seatsAvailable: 0 };
    const startedEvent: EventItem = {
      ...upcomingEvent,
      id: '3',
      dateTime: new Date(Date.now() - 86400000).toISOString()
    };

    const { rerender } = render(
      <MemoryRouter>
        <EventCard event={upcomingEvent} />
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: /book tickets/i })).toBeEnabled();

    rerender(
      <MemoryRouter>
        <EventCard event={soldOutEvent} />
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();

    rerender(
      <MemoryRouter>
        <EventCard event={startedEvent} />
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: /event started/i })).toBeDisabled();
  });
});
