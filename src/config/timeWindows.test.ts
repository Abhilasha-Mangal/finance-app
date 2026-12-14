import { describe, expect, it } from 'vitest';
import { WINDOW_SPECS, isTimeWindow } from './timeWindows';

describe('timeWindows', () => {
  it('defines the three required windows', () => {
    expect(Object.keys(WINDOW_SPECS)).toEqual(['DAY', 'WEEK', 'QUARTER']);
    expect(WINDOW_SPECS.DAY.lookbackDays).toBe(1);
    expect(WINDOW_SPECS.WEEK.lookbackDays).toBe(7);
    expect(WINDOW_SPECS.QUARTER.lookbackDays).toBeGreaterThanOrEqual(90);
  });

  it('isTimeWindow only accepts known windows', () => {
    expect(isTimeWindow('WEEK')).toBe(true);
    expect(isTimeWindow('YEAR')).toBe(false);
    expect(isTimeWindow(undefined)).toBe(false);
    expect(isTimeWindow('toString')).toBe(false);
  });
});
