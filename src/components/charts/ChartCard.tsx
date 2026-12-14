import type { ReactNode } from 'react';
import { hasEnoughData } from '../../domain/metrics';
import type { SeriesEntry } from '../../hooks/usePriceSeries';
import { MarketError, type TimeWindow } from '../../types/market';
import { LastSessionBadge, StaleBadge } from '../feedback/Badges';
import { ErrorState } from '../feedback/ErrorState';
import { LoadingState } from '../feedback/LoadingState';
import { ComparisonLineChart } from './ComparisonLineChart';

interface Props {
  title: string;
  subtitle?: string;
  window: TimeWindow;
  entries: SeriesEntry[];
  footer?: ReactNode;
}

/**
 * Generic chart panel: loading / per-symbol error / empty handling around a chart.
 * Reused for the multi-company comparison and any future single-company graph.
 */
export function ChartCard({ title, subtitle, window, entries, footer }: Props) {
  const loading = entries.length > 0 && entries.every((e) => e.isLoading);
  const usable = entries.filter((e) => e.series && hasEnoughData(e.series));
  const failed = entries.filter((e) => e.error);
  const empty = entries.filter((e) => !e.isLoading && !e.error && !hasEnoughData(e.series));
  const lastSession = usable.some((e) => e.series?.isLastSession);
  const stale = usable.find((e) => e.series?.stale);

  return (
    <section className="card chart-card" aria-label={title}>
      <header>
        <h2>{title}</h2>
        {subtitle && <p className="muted">{subtitle}</p>}
        <div className="badges">
          {lastSession && <LastSessionBadge />}
          {stale?.series && <StaleBadge asOf={stale.series.asOf} />}
        </div>
      </header>

      {loading && <LoadingState label="Loading chart…" />}

      {failed.map((e) => (
        <ErrorState
          key={e.symbol}
          label={e.symbol}
          code={e.error instanceof MarketError ? e.error.code : undefined}
          message={e.error?.message}
        />
      ))}
      {empty.map((e) => (
        <ErrorState key={e.symbol} label={e.symbol} code="NO_DATA" />
      ))}

      {usable.length > 0 && (
        <ComparisonLineChart
          window={window}
          series={usable.map((e) => ({ symbol: e.symbol, points: e.series!.points }))}
        />
      )}
      {footer}
    </section>
  );
}
