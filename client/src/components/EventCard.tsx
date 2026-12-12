import { useState } from 'react';
import { Calendar, MapPin, Users, Pencil, Trash2, Ticket, Plus, Minus } from 'lucide-react';
import type { EventItem } from '../types/Event';

interface EventCardProps {
  event: EventItem;
  isAdmin: boolean;
  onBook: (eventId: string, tickets: number) => Promise<void>;
  onEdit: (event: EventItem) => void;
  onDelete: (eventId: string) => void;
  onAddSeats: (eventId: string, seats: number) => Promise<void>;
}

export default function EventCard({
  event,
  isAdmin,
  onBook,
  onEdit,
  onDelete,
  onAddSeats,
}: EventCardProps) {
  const [showBookingBox, setShowBookingBox] = useState(false);
  const [tickets, setTickets] = useState('1');
  const [ticketHint, setTicketHint] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [seatsToAdd, setSeatsToAdd] = useState('10');
  const [addingSeats, setAddingSeats] = useState(false);

  const hasStarted = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const isBookDisabled = hasStarted || isSoldOut;

  const formattedDate = new Date(event.dateTime).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const parsedTickets = Number(tickets);
  const isTicketCountValid =
    tickets !== '' &&
    Number.isInteger(parsedTickets) &&
    parsedTickets >= 1 &&
    parsedTickets <= event.seatsAvailable;
  const numericTickets = isTicketCountValid ? parsedTickets : 0;

  const handleTicketChange = (raw: string) => {
    if (raw === '') {
      setTickets('');
      setTicketHint('');
      return;
    }

    if (!/^\d+$/.test(raw)) {
      return;
    }

    const nextCount = Number(raw);
    if (nextCount < 1) {
      return;
    }

    if (nextCount > event.seatsAvailable) {
      setTicketHint(`Maximum ${event.seatsAvailable} seats available`);
      return;
    }

    setTicketHint('');
    setTickets(String(nextCount));
  };

  const handleStepTickets = (delta: number) => {
    const base = tickets === '' ? 1 : parsedTickets;
    const next = Math.min(event.seatsAvailable, Math.max(1, base + delta));
    setTicketHint('');
    setTickets(String(next));
  };

  const handleConfirmBooking = async () => {
    if (!isTicketCountValid) return;
    setBookingLoading(true);
    try {
      await onBook(event.id, parsedTickets);
      setShowBookingBox(false);
      setTickets('1');
      setTicketHint('');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleAddSeatsSubmit = async () => {
    const count = Number(seatsToAdd);
    if (!Number.isInteger(count) || count < 1) return;
    setAddingSeats(true);
    try {
      await onAddSeats(event.id, count);
    } finally {
      setAddingSeats(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col justify-between overflow-hidden">
      <div className="p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 capitalize">
            {event.category}
          </span>
          <span className="text-xs font-mono font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
            {event.eventCode}
          </span>
        </div>

        <h3 className="text-lg font-bold text-slate-900 mb-2 line-clamp-1">{event.name}</h3>

        <div className="space-y-1.5 text-sm text-slate-600 mb-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
            <span>{formattedDate}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-slate-400 shrink-0" />
            <span className={isSoldOut ? 'text-rose-600 font-semibold' : ''}>
              {event.seatsAvailable} seats available
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <div>
            <p className="text-xs text-slate-400">Ticket Price</p>
            <p className="text-xl font-bold text-slate-900">
              ${Number(event.ticketPrice).toFixed(2)}
            </p>
          </div>

          <button
            type="button"
            disabled={isBookDisabled}
            onClick={() => setShowBookingBox((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-sm font-semibold transition cursor-pointer"
          >
            <Ticket className="h-4 w-4" />
            {hasStarted ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book'}
          </button>
        </div>

        {showBookingBox && !isBookDisabled && (
          <div className="mt-4 p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor={`tickets-${event.id}`}
                className="text-xs font-semibold text-slate-700"
              >
                Tickets
              </label>
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={tickets === '' || parsedTickets <= 1}
                  onClick={() => handleStepTickets(-1)}
                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  id={`tickets-${event.id}`}
                  type="text"
                  inputMode="numeric"
                  value={tickets}
                  onChange={(e) => handleTicketChange(e.target.value)}
                  className="w-16 px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-sm text-center font-medium"
                />
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={parsedTickets >= event.seatsAvailable}
                  onClick={() => handleStepTickets(1)}
                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {ticketHint && (
              <p className="text-xs text-amber-700 font-medium">{ticketHint}</p>
            )}

            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Total</span>
              <span className="font-bold text-slate-900">
                ${(Number(event.ticketPrice) * numericTickets).toFixed(2)}
              </span>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowBookingBox(false);
                  setTicketHint('');
                }}
                className="flex-1 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={bookingLoading || !isTicketCountValid}
                onClick={handleConfirmBooking}
                className="flex-1 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {bookingLoading ? 'Booking...' : 'Confirm Booking'}
              </button>
            </div>
          </div>
        )}
      </div>

      {isAdmin && (
        <div className="bg-slate-50 border-t border-slate-200 px-5 py-3 space-y-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit(event)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete(event.id)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg border border-rose-200 bg-white text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              aria-label="Add Seats"
              value={seatsToAdd}
              onChange={(e) => setSeatsToAdd(e.target.value)}
              className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
            />
            <button
              type="button"
              disabled={addingSeats}
              onClick={handleAddSeatsSubmit}
              className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              + Add Seats
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
