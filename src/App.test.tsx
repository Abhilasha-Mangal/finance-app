import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from './App';
import { ErrorBoundary } from './components/feedback/ErrorBoundary';
import { MockProvider } from './services/mockProvider';

describe('App', () => {
  it('renders the dashboard shell with the mock provider', async () => {
    render(<App provider={new MockProvider({ latencyMs: 0 })} />);
    expect(screen.getByRole('heading', { level: 1, name: /IBM Market Dashboard/ })).toBeInTheDocument();
    expect(await screen.findByLabelText('IBM quote')).toBeInTheDocument();
  });
});

describe('ErrorBoundary', () => {
  it('shows a fallback instead of a blank page when a child crashes', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const Boom = () => {
      throw new Error('kaboom');
    };
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(/something went wrong/i);
  });
});
