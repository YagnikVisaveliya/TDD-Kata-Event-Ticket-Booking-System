import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SearchBar from '../../components/SearchBar';

describe('SearchBar', () => {
  it('calls onSearch with entered filters and resets on Clear', async () => {
    const onSearch = vi.fn();
    const onReset = vi.fn();
    const user = userEvent.setup();

    render(<SearchBar onSearch={onSearch} onReset={onReset} />);

    await user.type(screen.getByPlaceholderText(/search event name/i), 'Jazz');
    await user.type(screen.getByPlaceholderText(/venue/i), 'Arena');
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await user.type(screen.getByPlaceholderText(/min price/i), '25');
    await user.type(screen.getByPlaceholderText(/max price/i), '150');

    await user.click(screen.getByRole('button', { name: /search/i }));

    expect(onSearch).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Jazz',
        venue: 'Arena',
        category: 'concert',
        minPrice: '25',
        maxPrice: '150',
      })
    );

    await user.click(screen.getByRole('button', { name: /reset/i }));
    expect(onReset).toHaveBeenCalled();
  });
});
