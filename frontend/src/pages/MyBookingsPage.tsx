import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, MapPin, Ticket, XCircle, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, ApiClientError } from '../services/api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../contexts/ToastContext';
import { formatCurrency, formatLocalDateTime, isEventStarted } from '../utils/format';
import type { BookingItem } from '../types/api';

type BookingTab = 'ALL' | 'UPCOMING' | 'PAST' | 'CANCELLED';

export function MyBookingsPage() {
  const [tab, setTab] = useState<BookingTab>('ALL');
  const [cancelTarget, setCancelTarget] = useState<BookingItem | null>(null);
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['bookings', 'me'],
    queryFn: () => api.bookings.me()
  });

  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) => api.bookings.cancel(bookingId),
    onSuccess: (res) => {
      setCancelTarget(null);
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      showToast(
        `Cancelled booking for ${res.booking.eventName}. ${res.booking.tickets} seat(s) restored.`,
        'success'
      );
    },
    onError: (err) => {
      setCancelTarget(null);
      showToast(
        err instanceof ApiClientError ? err.message : 'Unable to cancel booking.',
        'error'
      );
    }
  });

  const bookings = useMemo(() => data?.bookings ?? [], [data?.bookings]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const started = isEventStarted(b.eventDateTime);
      if (tab === 'CANCELLED') return b.status === 'CANCELLED';
      if (tab === 'UPCOMING') return b.status === 'CONFIRMED' && !started;
      if (tab === 'PAST') return b.status === 'CONFIRMED' && started;
      return true;
    });
  }, [bookings, tab]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">
            View your ticket reservations, historical totals, and cancellation eligibility.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Browse More Events
        </Link>
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(['ALL', 'UPCOMING', 'PAST', 'CANCELLED'] as BookingTab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              tab === t
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {t === 'ALL'
              ? 'All Bookings'
              : t === 'UPCOMING'
                ? 'Upcoming'
                : t === 'PAST'
                  ? 'Past'
                  : 'Cancelled'}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl border border-slate-200 bg-white animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-600" />
          <p className="mt-2 text-sm font-semibold text-rose-900">
            {error instanceof ApiClientError ? error.message : 'Failed to load bookings.'}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Retry
          </button>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-xs">
          <Ticket className="mx-auto h-12 w-12 text-slate-400" />
          <h2 className="mt-3 text-lg font-semibold text-slate-900">No bookings found</h2>
          <p className="mt-1 text-sm text-slate-500">
            {tab === 'ALL'
              ? "You haven't booked any tickets yet."
              : `No ${tab.toLowerCase()} bookings to display.`}
          </p>
          <Link
            to="/"
            className="mt-4 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Explore Upcoming Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => {
            const started = isEventStarted(booking.eventDateTime);
            const canCancel = booking.canCancel && !started;

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        booking.status === 'CONFIRMED'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-mono font-semibold text-indigo-700">
                      {booking.eventCode}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      Ref #{booking.id.slice(0, 8).toUpperCase()}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900">{booking.eventName}</h2>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-indigo-500" />
                      {formatLocalDateTime(booking.eventDateTime)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-indigo-500" />
                      {booking.venue}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500">
                    Booked on {formatLocalDateTime(booking.bookedAt)} · {booking.tickets}{' '}
                    {booking.tickets === 1 ? 'ticket' : 'tickets'} ×{' '}
                    {formatCurrency(booking.ticketPriceAtBooking)}
                  </p>
                </div>

                <div className="flex flex-row items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-500">Total Price</p>
                    <p className="text-xl font-bold text-slate-900">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {booking.status === 'CONFIRMED' && (
                    <button
                      type="button"
                      disabled={!canCancel}
                      onClick={() => setCancelTarget(booking)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                        canCancel
                          ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                          : 'cursor-not-allowed bg-slate-100 text-slate-400'
                      }`}
                    >
                      <XCircle className="h-4 w-4" />
                      {canCancel ? 'Cancel Booking' : 'Event Started'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this booking?"
        description={
          cancelTarget
            ? `Are you sure you want to cancel ${cancelTarget.tickets} ticket(s) for "${cancelTarget.eventName}"? Seats will be released back to availability.`
            : ''
        }
        confirmLabel="Yes, Cancel Booking"
        cancelLabel="Keep Booking"
        isLoading={cancelMutation.isPending}
        onConfirm={() => cancelTarget && cancelMutation.mutate(cancelTarget.id)}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
