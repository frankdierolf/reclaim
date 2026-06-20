// Pay-per-query analytics: an HTTP-402 paywall in front of Umami.
//
//   GET /v1/sites/:websiteId/stats   ->  402 challenge  ->  (pay)  ->  real Umami stats
//
// Payment replaces login: anyone — human or AI agent — pays a sub-cent fee
// per request and gets the data. No account, no API key.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { config } from './config.js';
import { charge } from './mpp.js';
import { umamiGet } from './umami.js';
import { buyStats, buyerAddress, buyerEnabled } from './buyer.js';
import { tokenBalance, txUrl } from './chain.js';

const app = new Hono();

const demoHtml = readFileSync(fileURLToPath(new URL('./demo.html', import.meta.url)), 'utf8');
const faviconIco = new Uint8Array(readFileSync(fileURLToPath(new URL('./favicon.ico', import.meta.url))));
const appleIcon = new Uint8Array(readFileSync(fileURLToPath(new URL('./apple-touch-icon.png', import.meta.url))));
const ICON_CACHE = 'public, max-age=604800';

// Free: liveness + a self-describing price list (handy for agents).
app.get('/', (c) =>
  c.json({
    service: 'mpp-umami-paywall',
    description: 'Pay-per-query Umami analytics over MPP / Tempo',
    price: { amount: config.price, currency: config.tempo.currency, testnet: config.tempo.testnet },
    endpoints: { stats: 'GET /v1/sites/:websiteId/stats?startAt=<ms>&endAt=<ms>' },
  }),
);

app.get('/healthz', (c) => c.text('ok'));

app.get('/favicon.ico', (c) => c.body(faviconIco, 200, { 'Content-Type': 'image/x-icon', 'Cache-Control': ICON_CACHE }));
app.get('/apple-touch-icon.png', (c) => c.body(appleIcon, 200, { 'Content-Type': 'image/png', 'Cache-Control': ICON_CACHE }));

// Paid: the charge middleware gates this. The handler only runs after
// a valid payment, so here we just fetch and return the real analytics.
app.get('/v1/sites/:websiteId/stats', charge, async (c) => {
  const websiteId = c.req.param('websiteId');
  const qs = new URL(c.req.url).search; // forward startAt/endAt/filters verbatim
  const { status, body } = await umamiGet(`/websites/${websiteId}/stats${qs}`);
  return c.json(body as object, status as 200);
});

// ---- Live demo (the hackathon face): a buyer/agent paying the paywall ----

app.get('/demo', (c) => c.html(demoHtml));

app.get('/demo/info', (c) =>
  c.json({
    price: config.price,
    currency: config.tempo.currency,
    testnet: config.tempo.testnet,
    websiteId: config.demoWebsiteId,
    buyer: buyerAddress,
    recipient: config.tempo.recipient,
    umamiBase: config.umami.baseUrl,
    buyerEnabled,
  }),
);

// Total revenue so far = pathUSD held by the recipient wallet; plus agent balance.
app.get('/demo/state', async (c) => {
  try {
    const [revenue, buyerBalance] = await Promise.all([
      tokenBalance(config.tempo.recipient),
      buyerAddress ? tokenBalance(buyerAddress) : Promise.resolve(null),
    ]);
    return c.json({ revenue, buyerBalance });
  } catch (e: any) {
    return c.json({ error: e.message }, 200);
  }
});

// The agent buys one query for real (402 → pay on Tempo → data + receipt).
app.post('/demo/buy', async (c) => {
  if (!buyerEnabled) {
    return c.json({ ok: false, error: 'Demo buyer disabled: set CLIENT_PRIVATE_KEY' }, 200);
  }
  try {
    const r = await buyStats(config.demoWebsiteId);
    return c.json({ ...r, txUrl: r.receipt?.reference ? txUrl(r.receipt.reference) : null });
  } catch (e: any) {
    return c.json({ ok: false, error: e.message }, 200);
  }
});

serve({ fetch: app.fetch, port: config.port }, (info) => {
  console.log(`mpp-umami-paywall listening on :${info.port}`);
  console.log(`  price ${config.price} (${config.tempo.testnet ? 'testnet' : 'mainnet'}) -> ${config.tempo.recipient}`);
  console.log(`  reselling ${config.umami.baseUrl}`);
});
