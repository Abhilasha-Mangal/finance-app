import { COMPANIES } from '../../config/companies';
import { useQuotes } from '../../hooks/useQuotes';
import { QuoteCard } from './QuoteCard';

export function SummaryRow() {
  const symbols = COMPANIES.map((c) => c.symbol);
  const { data, isLoading, error } = useQuotes(symbols);

  return (
    <section aria-label="Quote summary" className="summary-row">
      {error && (
        <div role="alert" className="error-state">
          Could not load quotes: {error.message}
        </div>
      )}
      {COMPANIES.map((company) => (
        <QuoteCard
          key={company.symbol}
          company={company}
          isLoading={isLoading}
          result={data?.find((r) => r.symbol === company.symbol)}
        />
      ))}
    </section>
  );
}
