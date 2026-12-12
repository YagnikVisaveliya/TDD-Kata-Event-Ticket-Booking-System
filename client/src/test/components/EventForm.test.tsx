import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EventForm from '../../components/EventForm';

describe('EventForm', () => {
  it('submits new event payload when creating an event', async () => {
    const onSubmit = vi.fn().mockResolvedValueOnce(undefined);
    const user = userEvent.setup();

    render(<EventForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await user.type(screen.getByLabelText(/event code/i), 'EVT-500');
    await user.type(screen.getByLabelText(/event name/i), 'Tech Conf');
    await user.type(screen.getByLabelText(/venue/i), 'Convention Hall');
    await user.selectOptions(screen.getByLabelText(/category/i), 'conference');
    await user.type(screen.getByLabelText(/date & time/i), '2027-01-15T18:00');
    await user.clear(screen.getByLabelText(/ticket price/i));
    await user.type(screen.getByLabelText(/ticket price/i), '120');
    await user.clear(screen.getByLabelText(/seats available/i));
    await user.type(screen.getByLabelText(/seats available/i), '150');

    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        eventCode: 'EVT-500',
        name: 'Tech Conf',
        venue: 'Convention Hall',
        category: 'conference',
        ticketPrice: 120,
        seatsAvailable: 150,
      })
    );
  });
});
