import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { mergeSeries } from '../../domain/metrics';
import type { PricePoint, TimeWindow } from '../../types/market';

const COLORS = ['#0f62fe', '#da1e28', '#198038', '#8a3ffc', '#b28600'];

export function colorFor(index: number): string {
  return COLORS[index % COLORS.length];
}

export function formatTick(t: number, window: TimeWindow): string {
  const d = new Date(t);
  if (window === 'DAY') return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (window === 'WEEK') return d.toLocaleDateString([], { weekday: 'short', hour: '2-digit' });
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export interface ChartSeries {
  symbol: string;
  points: PricePoint[];
}

interface Props {
  series: ChartSeries[];
  window: TimeWindow;
  height?: number;
}

/** Presentational: draws rebased (% change) lines for any number of series. Fetches nothing. */
export function ComparisonLineChart({ series, window, height = 320 }: Props) {
  const data = mergeSeries(series);
  return (
    <div style={{ width: '100%', height }} data-testid="comparison-chart">
      <ResponsiveContainer initialDimension={{ width: 800, height }}>
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="t" type="number" domain={['dataMin', 'dataMax']} scale="time" tickFormatter={(t: number) => formatTick(t, window)} minTickGap={32} />
          <YAxis tickFormatter={(v: number) => `${v.toFixed(1)}%`} width={56} />
          <Tooltip
            labelFormatter={(t) => formatTick(Number(t), window)}
            formatter={(v) => (typeof v === 'number' ? `${v.toFixed(2)}%` : String(v))}
          />
          <Legend />
          {series.map((s, i) => (
            <Line key={s.symbol} type="monotone" dataKey={s.symbol} stroke={colorFor(i)} dot={false} strokeWidth={2} connectNulls isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
