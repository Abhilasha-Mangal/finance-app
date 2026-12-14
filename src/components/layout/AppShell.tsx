import type { ReactNode } from 'react';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <header className="shell-header">
        <h1>IBM Market Dashboard</h1>
        <p className="muted">IBM vs. major competitors. Data from Yahoo Finance, for demonstration only, not investment advice.</p>
      </header>
      <main>{children}</main>
    </div>
  );
}
