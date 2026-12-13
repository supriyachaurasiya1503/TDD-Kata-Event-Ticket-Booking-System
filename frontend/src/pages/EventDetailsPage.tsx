import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Minus,
  Plus,
  CheckCircle2,
  Ticket,
  AlertCircle
} from 'lucide-react';
import { api, ApiClientError } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import {
  formatCurrency,
  formatLocalDateTime,
  getEventImageUrl,
  isEventStarted
} from '../utils/format';
import type { BookingItem } from '../types/api';

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [tickets, setTickets] = useState(1);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);
  const [bookError, setBookError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['events', 'detail', id],
    queryFn: () => api.events.getById(id!),
    enabled: Boolean(id)
  });

  const bookMutation = useMutation({
    mutationFn: (qty: number) => api.events.book(id!, qty),
    onSuccess: (res) => {
      setConfirmedBooking(res.booking);
      setBookError(null);
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      showToast('Booking confirmed!', 'success');
    },
    onError: (err) => {
      setBookError(err instanceof ApiClientError ? err.message : 'Unable to book tickets.');
      queryClient.invalidateQueries({ queryKey: ['events'] });
    }
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 animate-pulse space-y-6">
        <div className="h-72 w-full rounded-3xl bg-slate-200" />
        <div className="h-8 w-1/2 rounded bg-slate-200" />
        <div className="h-32 w-full rounded-2xl bg-slate-100" />
      </div>
    );
  }

  if (isError || !data?.event) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-rose-500" />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Event Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">
          {error instanceof ApiClientError ? error.message : 'This event may have been removed.'}
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>
      </div>
    );
  }

  const event = data.event;
  const soldOut = event.seatsAvailable <= 0;
  const started = isEventStarted(event.dateTime);
  const disabled = soldOut || started;
  const totalPrice = event.ticketPrice * tickets;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all events
      </Link>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="relative h-64 sm:h-80 w-full bg-slate-900">
          <img
            src={getEventImageUrl(event.imageUrl, event.category)}
            alt={event.name}
            className="h-full w-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 text-white">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold">
                {event.category}
              </span>
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-mono font-semibold backdrop-blur-sm">
                {event.eventCode}
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">{event.name}</h1>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <Calendar className="h-5 w-5 text-indigo-600 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-slate-500">Date & Time</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {formatLocalDateTime(event.dateTime)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <MapPin className="h-5 w-5 text-indigo-600 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-slate-500">Venue</p>
                  <p className="text-sm font-semibold text-slate-900">{event.venue}</p>
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">About this event</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {event.description || 'Join us for an unforgettable live experience.'}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 font-medium text-slate-700">
                  <Users className="h-4 w-4 text-indigo-600" />
                  Seat Availability
                </span>
                <span className="font-semibold text-slate-900">
                  {event.seatsAvailable} of {event.totalCapacity} remaining
                </span>
              </div>
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all"
                  style={{
                    width: `${
                      event.totalCapacity > 0
                        ? Math.min(100, Math.round((event.seatsAvailable / event.totalCapacity) * 100))
                        : 0
                    }%`
                  }}
                />
              </div>
            </div>
          </div>

          {/* Booking Panel */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 h-fit space-y-5">
            {confirmedBooking ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2.5 text-emerald-700">
                  <CheckCircle2 className="h-6 w-6 shrink-0" />
                  <h2 className="text-lg font-bold">Booking Confirmed</h2>
                </div>
                <div className="rounded-xl bg-white p-4 border border-emerald-200 text-sm space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Reference</span>
                    <span className="font-mono font-bold text-slate-900">
                      {confirmedBooking.id.slice(0, 8).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Tickets</span>
                    <span className="font-semibold">{confirmedBooking.tickets}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Total Paid</span>
                    <span className="font-bold text-indigo-700">
                      {formatCurrency(confirmedBooking.totalPrice)}
                    </span>
                  </div>
                </div>
                <Link
                  to="/bookings"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <Ticket className="h-4 w-4" />
                  Go to My Bookings
                </Link>
              </div>
            ) : (
              <>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-medium text-slate-600">Ticket Price</span>
                  <span className="text-2xl font-extrabold text-slate-900">
                    {formatCurrency(event.ticketPrice)}
                  </span>
                </div>

                {!disabled && (
                  <div className="space-y-3">
                    <label className="block text-sm font-medium text-slate-700">
                      Select Quantity
                    </label>
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={tickets <= 1 || bookMutation.isPending}
                        onClick={() => setTickets((t) => Math.max(1, t - 1))}
                        className="rounded-lg p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="text-base font-bold text-slate-900">{tickets}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={tickets >= event.seatsAvailable || bookMutation.isPending}
                        onClick={() => setTickets((t) => Math.min(event.seatsAvailable, t + 1))}
                        className="rounded-lg p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-2 text-sm">
                      <span className="font-medium text-slate-600">Total</span>
                      <span className="text-lg font-bold text-indigo-700">
                        {formatCurrency(totalPrice)}
                      </span>
                    </div>
                  </div>
                )}

                {bookError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800">
                    {bookError}
                  </div>
                )}

                <button
                  type="button"
                  disabled={disabled || bookMutation.isPending}
                  onClick={() => bookMutation.mutate(tickets)}
                  className={`w-full rounded-xl py-3 text-sm font-semibold transition-colors ${
                    disabled
                      ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm'
                  }`}
                >
                  {soldOut
                    ? 'Sold Out'
                    : started
                      ? 'Event Already Started'
                      : bookMutation.isPending
                        ? 'Reserving Seats...'
                        : `Book ${tickets} ${tickets === 1 ? 'Ticket' : 'Tickets'}`}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
