import { Calendar, MapPin, Users, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { EventItem } from '../types/api';
import {
  formatCurrency,
  formatLocalDateTime,
  getEventImageUrl,
  isEventStarted
} from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onQuickBook?: (event: EventItem) => void;
}

export function EventCard({ event, onQuickBook }: EventCardProps) {
  const soldOut = event.seatsAvailable <= 0;
  const started = isEventStarted(event.dateTime);
  const disabled = soldOut || started;

  const availabilityBadge = soldOut ? (
    <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
      Sold Out
    </span>
  ) : started ? (
    <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
      Started
    </span>
  ) : event.seatsAvailable <= 20 ? (
    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
      Only {event.seatsAvailable} left
    </span>
  ) : (
    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
      {event.seatsAvailable} seats left
    </span>
  );

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative h-48 w-full overflow-hidden bg-slate-200">
        <img
          src={getEventImageUrl(event.imageUrl, event.category)}
          alt={event.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="rounded-full bg-slate-900/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
            {event.category}
          </span>
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-mono font-semibold text-slate-800 shadow-sm">
            {event.eventCode}
          </span>
        </div>
        <div className="absolute bottom-3 right-3 rounded-lg bg-white/95 px-3 py-1 text-sm font-bold text-indigo-700 shadow-sm">
          {formatCurrency(event.ticketPrice)}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          {availabilityBadge}
        </div>

        <Link
          to={`/events/${event.id}`}
          className="text-lg font-bold text-slate-900 hover:text-indigo-600 transition-colors line-clamp-1"
        >
          {event.name}
        </Link>

        <div className="mt-3 space-y-1.5 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-500" />
            <span className="truncate">{formatLocalDateTime(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-500" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-indigo-500" />
            <span>
              {event.seatsAvailable} / {event.totalCapacity} seats available
            </span>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onQuickBook?.(event)}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
              disabled
                ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm'
            }`}
          >
            {soldOut ? 'Sold Out' : started ? 'Event Started' : 'Book Tickets'}
          </button>
          <Link
            to={`/events/${event.id}`}
            aria-label={`View details for ${event.name}`}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 hover:text-indigo-600 transition-colors"
          >
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
