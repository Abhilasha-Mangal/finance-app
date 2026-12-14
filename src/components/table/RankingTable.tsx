import { rankByChange, seriesChangePercent } from '../../domain/metrics';
import type { SeriesEntry } from '../../hooks/usePriceSeries';

interface Props {
  entries: SeriesEntry[];
  windowLabel: string;
}

export function RankingTable({ entries, windowLabel }: Props) {
  const rows = rankByChange(
    entries.map((e) => ({
      symbol: e.symbol,
      changePercent: e.series ? seriesChangePercent(e.series) : null,
    })),
  );

  return (
    <section className="card" aria-label="Ranking">
      <h2>Ranking: {windowLabel}</h2>
      <table>
        <thead>
          <tr>
            <th>Rank</th>
            <th>Symbol</th>
            <th>Change</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.symbol}>
              <td>{r.rank ?? '–'}</td>
              <td>{r.symbol}</td>
              <td className={r.changePercent === null ? 'muted' : r.changePercent >= 0 ? 'up' : 'down'}>
                {r.changePercent === null ? 'n/a' : `${r.changePercent >= 0 ? '+' : ''}${r.changePercent.toFixed(2)}%`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
