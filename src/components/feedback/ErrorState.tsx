import type { MarketErrorCode } from '../../types/market';

const FRIENDLY: Record<MarketErrorCode, string> = {
  INVALID_SYMBOL: 'This symbol was not recognised.',
  RATE_LIMITED: 'Too many requests. Please wait a moment and try again.',
  UPSTREAM_UNAVAILABLE: 'The market data provider is temporarily unavailable.',
  NO_DATA: 'No data is available for this period.',
  NETWORK: 'Could not reach the market data service.',
};

export function friendlyMessage(code: MarketErrorCode | undefined, fallback?: string): string {
  return (code && FRIENDLY[code]) || fallback || 'Data unavailable.';
}

export function ErrorState({ code, message, label }: { code?: MarketErrorCode; message?: string; label?: string }) {
  return (
    <div role="alert" className="error-state">
      {label && <strong>{label}: </strong>}
      {friendlyMessage(code, message)}
    </div>
  );
}
