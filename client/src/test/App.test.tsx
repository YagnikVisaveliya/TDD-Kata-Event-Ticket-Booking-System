import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from '../App';

describe('App component', () => {
  it('renders the login page on the default route', () => {
    render(<App />);
    const heading = screen.getByRole('heading', { name: /Sign in to EventPulse/i });
    expect(heading).toBeInTheDocument();
  });
});
