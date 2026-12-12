import { useCallback, useEffect, useState } from 'react';
import { Plus, CalendarDays } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import {
  addSeats,
  bookEvent,
  createEvent,
  deleteEvent,
  getEvents,
  searchEvents,
  updateEvent,
} from '../api/events';
import type { EventItem, EventPayload, EventSearchParams } from '../types/Event';
import Navbar from '../components/Navbar';
import SearchBar from '../components/SearchBar';
import EventCard from '../components/EventCard';
import EventForm from '../components/EventForm';
import Pagination from '../components/Pagination';

export default function DashboardPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [activeFilters, setActiveFilters] = useState<EventSearchParams | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);

  const loadEvents = useCallback(async (targetPage: number, filters: EventSearchParams | null) => {
    setLoading(true);
    try {
      const data = filters
        ? await searchEvents({ ...filters, page: targetPage, limit: 9 })
        : await getEvents(targetPage, 9);
      setEvents(data.events);
      setPage(data.pagination.page);
      setTotalPages(data.pagination.totalPages);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents(1, null);
  }, [loadEvents]);

  const handleSearch = (filters: EventSearchParams) => {
    const hasFilter = Object.values(filters).some((v) => v !== undefined && v !== '');
    const nextFilters = hasFilter ? filters : null;
    setActiveFilters(nextFilters);
    loadEvents(1, nextFilters);
  };

  const handleReset = () => {
    setActiveFilters(null);
    loadEvents(1, null);
  };

  const handleBook = async (eventId: string, tickets: number) => {
    try {
      await bookEvent(eventId, tickets);
      toast.success(`Booked ${tickets} ticket${tickets > 1 ? 's' : ''}!`);
      await loadEvents(page, activeFilters);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Booking failed');
    }
  };

  const handleAddSeats = async (eventId: string, seats: number) => {
    try {
      await addSeats(eventId, seats);
      toast.success(`Added ${seats} seats`);
      await loadEvents(page, activeFilters);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to add seats');
    }
  };

  const handleDelete = async (eventId: string) => {
    try {
      await deleteEvent(eventId);
      toast.success('Event deleted');
      await loadEvents(page, activeFilters);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete event');
    }
  };

  const handleFormSubmit = async (payload: EventPayload) => {
    try {
      if (editingEvent) {
        await updateEvent(editingEvent.id, payload);
        toast.success('Event updated');
      } else {
        await createEvent(payload);
        toast.success('Event created');
      }
      setShowForm(false);
      setEditingEvent(null);
      await loadEvents(page, activeFilters);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save event');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Upcoming Events</h1>
            <p className="text-sm text-slate-500 mt-1">
              Discover live concerts, conferences, sports, and theatre near you.
            </p>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setEditingEvent(null);
                setShowForm(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              + Add Event
            </button>
          )}
        </div>

        <SearchBar onSearch={handleSearch} onReset={handleReset} />

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse p-5"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <CalendarDays className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-slate-800">No upcoming events found</h3>
            <p className="text-sm text-slate-500 mt-1">
              Try adjusting your search filters or check back later.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((evt) => (
                <EventCard
                  key={evt.id}
                  event={evt}
                  isAdmin={isAdmin}
                  onBook={handleBook}
                  onEdit={(e) => {
                    setEditingEvent(e);
                    setShowForm(true);
                  }}
                  onDelete={handleDelete}
                  onAddSeats={handleAddSeats}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={(nextPage) => loadEvents(nextPage, activeFilters)}
              />
            )}
          </>
        )}
      </main>

      {showForm && (
        <EventForm
          initialEvent={editingEvent}
          onSubmit={handleFormSubmit}
          onCancel={() => {
            setShowForm(false);
            setEditingEvent(null);
          }}
        />
      )}
    </div>
  );
}
