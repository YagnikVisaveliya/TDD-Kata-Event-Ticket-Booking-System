import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EventCard from '../../components/EventCard';
import type { EventItem } from '../../types/Event';

const futureIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

const baseEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'EVT-101',
  name: 'Symphony Live',
  venue: 'Grand Hall',
  category: 'concert',
  dateTime: futureIso,
  ticketPrice: 75,
  seatsAvailable: 40,
};

describe('EventCard', () => {
  it('renders event details and allows booking selected ticket quantity', async () => {
    const onBook = vi.fn().mockResolvedValueOnce(undefined);
    const user = userEvent.setup();

    render(
      <EventCard
        event={baseEvent}
        isAdmin={false}
        onBook={onBook}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onAddSeats={vi.fn()}
      />
    );

    expect(screen.getByText('EVT-101')).toBeInTheDocument();
    expect(screen.getByText('Symphony Live')).toBeInTheDocument();
    expect(screen.getByText(/Grand Hall/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^book$/i }));
    const qtyInput = screen.getByLabelText(/tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '3');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(onBook).toHaveBeenCalledWith('evt-1', 3);
  });

  it('disables Book button when event is sold out', () => {
    render(
      <EventCard
        event={{ ...baseEvent, seatsAvailable: 0 }}
        isAdmin={false}
        onBook={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onAddSeats={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('disables Book button when event has already started', () => {
    render(
      <EventCard
        event={{ ...baseEvent, dateTime: pastIso }}
        isAdmin={false}
        onBook={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onAddSeats={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: /event started/i })).toBeDisabled();
  });

  it('shows admin actions and triggers onAddSeats when isAdmin is true', async () => {
    const onAddSeats = vi.fn().mockResolvedValueOnce(undefined);
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const user = userEvent.setup();

    render(
      <EventCard
        event={baseEvent}
        isAdmin={true}
        onBook={vi.fn()}
        onEdit={onEdit}
        onDelete={onDelete}
        onAddSeats={onAddSeats}
      />
    );

    await user.click(screen.getByRole('button', { name: /edit/i }));
    expect(onEdit).toHaveBeenCalledWith(baseEvent);

    await user.click(screen.getByRole('button', { name: /delete/i }));
    expect(onDelete).toHaveBeenCalledWith('evt-1');

    const seatsInput = screen.getByLabelText(/add seats/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '25');
    await user.click(screen.getByRole('button', { name: /\+ add seats/i }));
    expect(onAddSeats).toHaveBeenCalledWith('evt-1', 25);
  });

  it('prevents entering ticket count greater than seatsAvailable and disables + at max', async () => {
    const onBook = vi.fn();
    const user = userEvent.setup();

    render(
      <EventCard
        event={{ ...baseEvent, seatsAvailable: 5 }}
        isAdmin={false}
        onBook={onBook}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onAddSeats={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: /^book$/i }));
    const qtyInput = screen.getByLabelText(/tickets/i) as HTMLInputElement;

    await user.clear(qtyInput);
    await user.type(qtyInput, '50');
    expect(qtyInput.value).toBe('5');

    const plusBtn = screen.getByRole('button', { name: /increase quantity/i });
    expect(plusBtn).toBeDisabled();

    await user.clear(qtyInput);
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();
    expect(onBook).not.toHaveBeenCalled();
  });
});
