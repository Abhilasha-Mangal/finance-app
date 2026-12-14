import { createApp } from './app';

const port = Number(process.env.PORT ?? 8787);
const ttlSeconds = Number(process.env.CACHE_TTL_SECONDS ?? 60);

createApp({ ttlSeconds }).listen(port, () => {
  console.log(`Market proxy listening on http://localhost:${port}`);
});
