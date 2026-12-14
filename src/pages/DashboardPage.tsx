import { SummaryRow } from '../components/cards/SummaryRow';
import { ChartCard } from '../components/charts/ChartCard';
import { WindowTabs } from '../components/layout/WindowTabs';
import { RankingTable } from '../components/table/RankingTable';
import { COMPANIES } from '../config/companies';
import { useDashboardState } from '../hooks/useDashboardState';
import { usePriceSeries } from '../hooks/usePriceSeries';
import { WINDOW_SPECS } from '../config/timeWindows';

const SYMBOLS = COMPANIES.map((c) => c.symbol);

export function DashboardPage() {
  const { window, setWindow } = useDashboardState();
  const entries = usePriceSeries(SYMBOLS, window);
  const spec = WINDOW_SPECS[window];

  return (
    <>
      <SummaryRow />
      <WindowTabs value={window} onChange={setWindow} />
      <ChartCard
        title={`${spec.label}: % change comparison`}
        subtitle={`${spec.description}. Each line is rebased to 0% at the start of the period.`}
        window={window}
        entries={entries}
      />
      <RankingTable entries={entries} windowLabel={spec.label} />
    </>
  );
}
