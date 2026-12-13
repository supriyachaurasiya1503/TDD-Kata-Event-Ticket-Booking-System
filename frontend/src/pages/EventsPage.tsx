import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, SlidersHorizontal, X, CalendarX2, AlertCircle } from 'lucide-react';
import { api, ApiClientError } from '../services/api';
import { EventCard } from '../components/EventCard';
import { BookTicketModal } from '../components/BookTicketModal';
import { EventGridSkeleton } from '../components/Skeletons';
import { EVENT_CATEGORIES } from '../utils/format';
import type { EventItem, SearchEventFilters } from '../types/api';

export function EventsPage() {
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);

  const filters: SearchEventFilters = useMemo(
    () => ({
      ...(name.trim() ? { name: name.trim() } : {}),
      ...(venue.trim() ? { venue: venue.trim() } : {}),
      ...(category ? { category } : {}),
      ...(startDate ? { startDate: new Date(`${startDate}T00:00:00Z`).toISOString() } : {}),
      ...(endDate ? { endDate: new Date(`${endDate}T23:59:59Z`).toISOString() } : {}),
      ...(minPrice ? { minPrice } : {}),
      ...(maxPrice ? { maxPrice } : {})
    }),
    [name, venue, category, startDate, endDate, minPrice, maxPrice]
  );

  const hasActiveFilters = Object.keys(filters).length > 0;

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['events', 'list', filters],
    queryFn: () => (hasActiveFilters ? api.events.search(filters) : api.events.list())
  });

  const events = data?.events ?? [];

  const clearFilters = () => {
    setName('');
    setVenue('');
    setCategory('');
    setStartDate('');
    setEndDate('');
    setMinPrice('');
    setMaxPrice('');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Hero section */}
      <section className="relative overflow-hidden rounded-3xl bg-slate-900 px-6 py-10 text-white shadow-lg sm:px-10 sm:py-12">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-200 ring-1 ring-inset ring-indigo-400/30">
            Converge Live Experiences
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Discover. Book. Experience.
          </h1>
          <p className="mt-3 text-base text-slate-300">
            Explore curated concerts, tech conferences, championship sports, and live workshops
            with instant seat confirmation.
          </p>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-600/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-20 h-64 w-64 rounded-full bg-violet-600/20 blur-3xl"
        />
      </section>

      {/* Search & Filter Controls */}
      <section
        aria-label="Search and filter events"
        className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-4"
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Search events by name..."
              aria-label="Search events by name"
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="relative flex-1 md:max-w-xs">
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Filter by venue or city..."
              aria-label="Filter by venue"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
              showAdvanced
                ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                : 'border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              <X className="h-4 w-4" />
              Clear
            </button>
          )}
        </div>

        {/* Category pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategory('')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              category === ''
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Categories
          </button>
          {EVENT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(category === cat ? '' : cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                category === cat
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Advanced Date & Price Range */}
        {showAdvanced && (
          <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="startDate" className="block text-xs font-medium text-slate-600">
                From Date
              </label>
              <input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="endDate" className="block text-xs font-medium text-slate-600">
                To Date
              </label>
              <input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="minPrice" className="block text-xs font-medium text-slate-600">
                Min Price ($)
              </label>
              <input
                id="minPrice"
                type="number"
                min={0}
                step="1"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="0"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="maxPrice" className="block text-xs font-medium text-slate-600">
                Max Price ($)
              </label>
              <input
                id="maxPrice"
                type="number"
                min={0}
                step="1"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="500"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}
      </section>

      {/* Results Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900">
          {hasActiveFilters ? 'Matching Events' : 'Upcoming Events'}
        </h2>
        {!isLoading && !isError && (
          <span className="text-sm text-slate-500">
            {events.length} {events.length === 1 ? 'event' : 'events'} available
          </span>
        )}
      </div>

      {/* Content states */}
      {isLoading ? (
        <EventGridSkeleton />
      ) : isError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-600" />
          <h3 className="mt-3 text-base font-semibold text-rose-900">
            {error instanceof ApiClientError ? error.message : 'Failed to load events'}
          </h3>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            Try Again
          </button>
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-xs">
          <CalendarX2 className="mx-auto h-12 w-12 text-slate-400" />
          <h3 className="mt-3 text-lg font-semibold text-slate-900">
            {hasActiveFilters ? 'No events match your filters' : 'No upcoming events'}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {hasActiveFilters
              ? 'Try adjusting your search terms, dates, or price range.'
              : 'Check back soon for newly announced experiences.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Reset All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onQuickBook={(selected) => setBookingEvent(selected)}
            />
          ))}
        </div>
      )}

      <BookTicketModal event={bookingEvent} onClose={() => setBookingEvent(null)} />
    </div>
  );
}
