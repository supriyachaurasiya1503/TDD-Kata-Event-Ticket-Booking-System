import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Armchair, Search, X } from 'lucide-react';
import { api, ApiClientError } from '../services/api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../contexts/ToastContext';
import {
  EVENT_CATEGORIES,
  formatCurrency,
  formatLocalDateTime,
  isEventStarted
} from '../utils/format';
import type { CreateEventPayload, EventItem } from '../types/api';

function toLocalDateTimeInput(isoString?: string): string {
  const d = isoString ? new Date(isoString) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AdminDashboardPage() {
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState('25');

  // Form state
  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState<string>('Conference');
  const [dateTime, setDateTime] = useState(toLocalDateTimeInput());
  const [ticketPrice, setTicketPrice] = useState('49.99');
  const [seatsAvailable, setSeatsAvailable] = useState('100');
  const [imageUrl, setImageUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ['events', 'admin'],
    queryFn: () => api.events.listAdmin()
  });

  const events = useMemo(() => data?.events ?? [], [data?.events]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.eventCode.toLowerCase().includes(q) ||
        e.venue.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q)
    );
  }, [events, search]);

  const metrics = useMemo(() => {
    const upcoming = events.filter((e) => !isEventStarted(e.dateTime));
    const totalSeats = upcoming.reduce((sum, e) => sum + e.seatsAvailable, 0);
    const soldOut = upcoming.filter((e) => e.seatsAvailable === 0).length;
    return {
      total: events.length,
      upcoming: upcoming.length,
      totalSeats,
      soldOut
    };
  }, [events]);

  const openCreateModal = () => {
    setEditingEvent(null);
    setEventCode('');
    setName('');
    setDescription('');
    setVenue('');
    setCategory('Conference');
    setDateTime(toLocalDateTimeInput());
    setTicketPrice('49.99');
    setSeatsAvailable('100');
    setImageUrl('');
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (evt: EventItem) => {
    setEditingEvent(evt);
    setEventCode(evt.eventCode);
    setName(evt.name);
    setDescription(evt.description);
    setVenue(evt.venue);
    setCategory(evt.category);
    setDateTime(toLocalDateTimeInput(evt.dateTime));
    setTicketPrice(String(evt.ticketPrice));
    setSeatsAvailable(String(evt.seatsAvailable));
    setImageUrl(evt.imageUrl);
    setFormError(null);
    setFormOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async (payload: CreateEventPayload) => {
      if (editingEvent) {
        return api.events.update(editingEvent.id, payload);
      }
      return api.events.create(payload);
    },
    onSuccess: () => {
      setFormOpen(false);
      queryClient.invalidateQueries({ queryKey: ['events'] });
      showToast(editingEvent ? 'Event updated successfully.' : 'Event created successfully.', 'success');
    },
    onError: (err) => {
      setFormError(err instanceof ApiClientError ? err.message : 'Failed to save event.');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.events.delete(id),
    onSuccess: () => {
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['events'] });
      showToast('Event deleted from active listings.', 'success');
    },
    onError: (err) => {
      setDeleteTarget(null);
      showToast(err instanceof ApiClientError ? err.message : 'Failed to delete event.', 'error');
    }
  });

  const addSeatsMutation = useMutation({
    mutationFn: ({ id, seats }: { id: string; seats: number }) => api.events.addSeats(id, seats),
    onSuccess: (res) => {
      setSeatsTarget(null);
      queryClient.invalidateQueries({ queryKey: ['events'] });
      showToast(`Updated seats for ${res.event.name} (${res.event.seatsAvailable} available).`, 'success');
    },
    onError: (err) => {
      showToast(err instanceof ApiClientError ? err.message : 'Failed to add seats.', 'error');
    }
  });

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedPrice = Number(ticketPrice);
    const parsedSeats = Number(seatsAvailable);

    if (!eventCode.trim() || !name.trim() || !venue.trim() || !dateTime) {
      setFormError('Please fill in all required fields.');
      return;
    }
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setFormError('Ticket price must be 0 or greater.');
      return;
    }
    if (!Number.isInteger(parsedSeats) || parsedSeats < 0) {
      setFormError('Seats available must be a whole number (0 or greater).');
      return;
    }

    saveMutation.mutate({
      eventCode: eventCode.trim(),
      name: name.trim(),
      description: description.trim(),
      venue: venue.trim(),
      category,
      dateTime: new Date(dateTime).toISOString(),
      ticketPrice: parsedPrice,
      seatsAvailable: parsedSeats,
      imageUrl: imageUrl.trim()
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage events, ticket pricing, and live seat inventory.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Event
        </button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Total Active Events</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{metrics.total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Upcoming Events</p>
          <p className="mt-1 text-2xl font-bold text-indigo-700">{metrics.upcoming}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Available Seats</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{metrics.totalSeats}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Sold Out Upcoming</p>
          <p className="mt-1 text-2xl font-bold text-rose-600">{metrics.soldOut}</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search events by code, name, or venue..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
        />
      </div>

      {/* Events Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Code</th>
                <th className="px-4 py-3.5">Event</th>
                <th className="px-4 py-3.5">Date & Time</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Seats</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Loading events...
                  </td>
                </tr>
              ) : filteredEvents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No events found.
                  </td>
                </tr>
              ) : (
                filteredEvents.map((evt) => {
                  const started = isEventStarted(evt.dateTime);
                  const soldOut = evt.seatsAvailable === 0;
                  return (
                    <tr key={evt.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-indigo-700">
                        {evt.eventCode}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">{evt.name}</p>
                        <p className="text-xs text-slate-500">
                          {evt.category} · {evt.venue}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                        {formatLocalDateTime(evt.dateTime)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {formatCurrency(evt.ticketPrice)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">
                        {evt.seatsAvailable} / {evt.totalCapacity}
                      </td>
                      <td className="px-4 py-3.5">
                        {started ? (
                          <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                            Past
                          </span>
                        ) : soldOut ? (
                          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                            Sold Out
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                            Upcoming
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSeatsTarget(evt);
                              setSeatsToAdd('25');
                            }}
                            title="Add seats"
                            aria-label={`Add seats to ${evt.name}`}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                          >
                            <Armchair className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(evt)}
                            title="Edit event"
                            aria-label={`Edit ${evt.name}`}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(evt)}
                            title="Delete event"
                            aria-label={`Delete ${evt.name}`}
                            className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Event Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-form-title"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 id="event-form-title" className="text-lg font-bold text-slate-900">
                {editingEvent ? 'Edit Event' : 'Create New Event'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close form"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="mt-4 space-y-4">
              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="evt-code" className="block text-xs font-semibold text-slate-700">
                    Event Code *
                  </label>
                  <input
                    id="evt-code"
                    type="text"
                    value={eventCode}
                    onChange={(e) => setEventCode(e.target.value)}
                    placeholder="CONF-2026"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="evt-category" className="block text-xs font-semibold text-slate-700">
                    Category *
                  </label>
                  <select
                    id="evt-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    {EVENT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="evt-name" className="block text-xs font-semibold text-slate-700">
                  Event Name *
                </label>
                <input
                  id="evt-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="FutureTech Summit"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  required
                />
              </div>

              <div>
                <label htmlFor="evt-venue" className="block text-xs font-semibold text-slate-700">
                  Venue *
                </label>
                <input
                  id="evt-venue"
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="Grand Convention Center"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="evt-date" className="block text-xs font-semibold text-slate-700">
                    Date & Time *
                  </label>
                  <input
                    id="evt-date"
                    type="datetime-local"
                    value={dateTime}
                    onChange={(e) => setDateTime(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="evt-price" className="block text-xs font-semibold text-slate-700">
                    Ticket Price ($) *
                  </label>
                  <input
                    id="evt-price"
                    type="number"
                    min={0}
                    step="0.01"
                    value={ticketPrice}
                    onChange={(e) => setTicketPrice(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="evt-seats" className="block text-xs font-semibold text-slate-700">
                    Seats Available *
                  </label>
                  <input
                    id="evt-seats"
                    type="number"
                    min={0}
                    step="1"
                    value={seatsAvailable}
                    onChange={(e) => setSeatsAvailable(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="evt-desc" className="block text-xs font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  id="evt-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="evt-img" className="block text-xs font-semibold text-slate-700">
                  Banner Image URL (optional)
                </label>
                <input
                  id="evt-img"
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saveMutation.isPending
                    ? 'Saving...'
                    : editingEvent
                      ? 'Save Changes'
                      : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Seats Modal */}
      {seatsTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Add Seats</h2>
            <p className="text-sm text-slate-600">
              Increase capacity for <span className="font-semibold">{seatsTarget.name}</span> (currently{' '}
              {seatsTarget.seatsAvailable} seats available).
            </p>
            <div>
              <label htmlFor="add-seats-input" className="block text-xs font-semibold text-slate-700">
                Additional Seats
              </label>
              <input
                id="add-seats-input"
                type="number"
                min={1}
                step="1"
                value={seatsToAdd}
                onChange={(e) => setSeatsToAdd(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSeatsTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={addSeatsMutation.isPending}
                onClick={() => {
                  const n = Number(seatsToAdd);
                  if (Number.isInteger(n) && n >= 1) {
                    addSeatsMutation.mutate({ id: seatsTarget.id, seats: n });
                  }
                }}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                {addSeatsMutation.isPending ? 'Adding...' : 'Add Seats'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete event?"
        description={
          deleteTarget
            ? `This will remove "${deleteTarget.name}" (${deleteTarget.eventCode}) from active listings while preserving historical booking records.`
            : ''
        }
        confirmLabel="Delete Event"
        cancelLabel="Cancel"
        isLoading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
