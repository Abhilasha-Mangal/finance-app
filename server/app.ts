import express, { type Express } from 'express';
import { createMarketRouter } from './routes/market';
import { createYahooClient, type YahooClient } from './yahooClient';

export interface AppOptions {
  client?: YahooClient;
  ttlSeconds?: number;
  now?: () => number;
}

export function createApp({ client = createYahooClient(), ttlSeconds = 60, now }: AppOptions = {}): Express {
  const app = express();
  app.disable('x-powered-by');
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });
  app.use('/api', createMarketRouter({ client, ttlSeconds, now }));
  return app;
}
