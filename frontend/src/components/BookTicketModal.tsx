import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, MapPin, Minus, Plus, CheckCircle2, X, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, ApiClientError } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import type { BookingItem, EventItem } from '../types/api';
import { formatCurrency, formatLocalDateTime } from '../utils/format';

interface BookTicketModalProps {
  event: EventItem | null;
  onClose: () => void;
}

export function BookTicketModal({ event, onClose }: BookTicketModalProps) {
  const [tickets, setTickets] = useState(1);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const mutation = useMutation({
    mutationFn: (qty: number) => api.events.book(event!.id, qty),
    onSuccess: (res) => {
      setConfirmedBooking(res.booking);
      setErrorMsg(null);
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      showToast(`Confirmed ${res.booking.tickets} ticket(s) for ${res.booking.eventName}!`, 'success');
    },
    onError: (err) => {
      const msg = err instanceof ApiClientError ? err.message : 'Failed to complete booking.';
      setErrorMsg(msg);
      queryClient.invalidateQueries({ queryKey: ['events'] });
    }
  });

  if (!event) return null;

  const maxTickets = Math.max(1, event.seatsAvailable);
  const totalPrice = event.ticketPrice * tickets;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 id="book-modal-title" className="text-lg font-bold text-slate-900">
            {confirmedBooking ? 'Booking Confirmed' : 'Reserve Your Tickets'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {confirmedBooking ? (
          <div className="p-6 space-y-5">
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-emerald-900 border border-emerald-200">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
              <div>
                <p className="font-semibold">Your tickets are confirmed!</p>
                <p className="text-xs text-emerald-700">
                  Booking Reference: <span className="font-mono font-bold">{confirmedBooking.id.slice(0, 8).toUpperCase()}</span>
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Event</span>
                <span className="font-semibold text-slate-900">{confirmedBooking.eventName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Venue</span>
                <span className="text-slate-800">{confirmedBooking.venue}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date & Time</span>
                <span className="text-slate-800">{formatLocalDateTime(confirmedBooking.eventDateTime)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tickets</span>
                <span className="font-semibold text-slate-900">{confirmedBooking.tickets}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2">
                <span className="font-semibold text-slate-700">Total Paid</span>
                <span className="text-base font-bold text-indigo-700">
                  {formatCurrency(confirmedBooking.totalPrice)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  {confirmedBooking.status}
                </span>
              </div>
            </div>

            <div className="flex gap-3">
              <Link
                to="/bookings"
                onClick={onClose}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Ticket className="h-4 w-4" />
                View My Bookings
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-5">
            <div>
              <span className="inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                {event.category} · {event.eventCode}
              </span>
              <h3 className="mt-1 text-xl font-bold text-slate-900">{event.name}</h3>
              <div className="mt-2 space-y-1 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-indigo-500" />
                  <span>{formatLocalDateTime(event.dateTime)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-indigo-500" />
                  <span>{event.venue}</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Number of Tickets</p>
                  <p className="text-xs text-slate-500">
                    {formatCurrency(event.ticketPrice)} per ticket · {event.seatsAvailable} available
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Decrease ticket quantity"
                    disabled={tickets <= 1 || mutation.isPending}
                    onClick={() => setTickets((t) => Math.max(1, t - 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={maxTickets}
                    value={tickets}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (!Number.isNaN(val)) {
                        setTickets(Math.min(maxTickets, Math.max(1, val)));
                      }
                    }}
                    aria-label="Ticket quantity"
                    className="w-14 rounded-lg border border-slate-200 py-1.5 text-center text-sm font-bold text-slate-900"
                  />
                  <button
                    type="button"
                    aria-label="Increase ticket quantity"
                    disabled={tickets >= event.seatsAvailable || mutation.isPending}
                    onClick={() => setTickets((t) => Math.min(event.seatsAvailable, t + 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-sm font-medium text-slate-600">Total Price</span>
                <span className="text-xl font-bold text-indigo-700">
                  {formatCurrency(totalPrice)}
                </span>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                {errorMsg}
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={mutation.isPending}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={mutation.isPending || event.seatsAvailable < 1}
                onClick={() => mutation.mutate(tickets)}
                className="flex-1 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50 transition-colors"
              >
                {mutation.isPending
                  ? 'Confirming Reservation...'
                  : `Confirm Booking (${formatCurrency(totalPrice)})`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
