import type { ReactNode } from 'react';
import { TIME_WINDOWS, type TimeWindow } from '../../types/market';
import { WINDOW_SPECS } from '../../config/timeWindows';

interface Props {
  value: TimeWindow;
  onChange: (w: TimeWindow) => void;
}

export function WindowTabs({ value, onChange }: Props): ReactNode {
  return (
    <div role="tablist" aria-label="Time window" className="tabs">
      {TIME_WINDOWS.map((w) => (
        <button
          key={w}
          role="tab"
          aria-selected={value === w}
          className={value === w ? 'tab tab-active' : 'tab'}
          onClick={() => onChange(w)}
        >
          {WINDOW_SPECS[w].label}
        </button>
      ))}
    </div>
  );
}
