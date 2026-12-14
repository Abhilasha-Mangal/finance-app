import type { Company } from '../../config/companies';
import type { Quote, Result } from '../../types/market';
import { StaleBadge } from '../feedback/Badges';
import { ErrorState } from '../feedback/ErrorState';

const fmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

interface Props {
  company: Company;
  result: Result<Quote> | undefined;
  isLoading: boolean;
}

export function QuoteCard({ company, result, isLoading }: Props) {
  const title = (
    <h3>
      {company.name} <span className="muted">({company.symbol})</span>
    </h3>
  );

  if (isLoading || !result) {
    return (
      <article className="card" aria-busy="true" aria-label={`${company.symbol} quote`}>
        {title}
        <p className="muted">Loading…</p>
      </article>
    );
  }

  if (!result.ok) {
    return (
      <article className="card" aria-label={`${company.symbol} quote`}>
        {title}
        <ErrorState code={result.error.code} message={result.error.message} />
      </article>
    );
  }

  const q = result.value;
  const up = q.change >= 0;
  return (
    <article className={company.isPrimary ? 'card card-primary' : 'card'} aria-label={`${company.symbol} quote`}>
      {title}
      <p className="price">
        {fmt.format(q.price)} <span className="muted">{q.currency}</span>
      </p>
      <p className={up ? 'delta up' : 'delta down'}>
        {up ? '▲' : '▼'} {fmt.format(Math.abs(q.change))} ({up ? '+' : '-'}
        {fmt.format(Math.abs(q.changePercent))}%)
      </p>
      {q.stale && <StaleBadge asOf={q.asOf} />}
    </article>
  );
}
