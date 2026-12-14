export function StaleBadge({ asOf }: { asOf: string }) {
  const time = new Date(asOf).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return <span className="badge badge-stale">Stale as of {time}</span>;
}

export function LastSessionBadge() {
  return <span className="badge badge-info">Last session</span>;
}
