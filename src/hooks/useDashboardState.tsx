import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { TimeWindow } from '../types/market';

interface DashboardState {
  window: TimeWindow;
  setWindow: (w: TimeWindow) => void;
}

const DashboardStateContext = createContext<DashboardState | null>(null);

export function DashboardStateProvider({ initialWindow = 'DAY', children }: { initialWindow?: TimeWindow; children: ReactNode }) {
  const [window, setWindow] = useState<TimeWindow>(initialWindow);
  const value = useMemo(() => ({ window, setWindow }), [window]);
  return <DashboardStateContext.Provider value={value}>{children}</DashboardStateContext.Provider>;
}

export function useDashboardState(): DashboardState {
  const ctx = useContext(DashboardStateContext);
  if (!ctx) throw new Error('useDashboardState must be used inside <DashboardStateProvider>.');
  return ctx;
}
