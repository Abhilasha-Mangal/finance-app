/**
 * Manual live check against Yahoo Finance via the proxy code path. Not part of CI (network-dependent).
 * Usage: npm run smoke
 */
import request from 'supertest';
import { createApp } from '../server/app';

const app = createApp({ ttlSeconds: 1 });

const quotes = await request(app).get('/api/quotes?symbols=IBM,MSFT');
console.log('quotes', quotes.status, JSON.stringify(quotes.body).slice(0, 300));

for (const window of ['DAY', 'WEEK', 'QUARTER']) {
  const h = await request(app).get(`/api/history?symbol=IBM&window=${window}`);
  const points = (h.body as { points?: unknown[] }).points?.length ?? 0;
  console.log('history', window, h.status, `${points} points`, h.body.isLastSession ? '(last session)' : '');
}

const bad = await request(app).get('/api/history?symbol=NOTAREALTICKER&window=WEEK');
console.log('invalid symbol', bad.status, JSON.stringify(bad.body));
