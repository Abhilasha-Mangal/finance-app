import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => cleanup());

// Note: jsdom has no ResizeObserver. Recharts' ResponsiveContainer then keeps its
// `initialDimension`, so charts render in tests without a stub.
