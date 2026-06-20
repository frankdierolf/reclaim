// Demo buyer. Installs the MPP fetch interceptor with a funded Tempo account,
// then makes a normal fetch to the paywalled endpoint. The interceptor catches
// the 402, pays, and retries — so `fetch` just returns the analytics.
//
//   CLIENT_PRIVATE_KEY=0x... DEMO_WEBSITE_ID=<id> npm run pay

import { privateKeyToAccount } from 'viem/accounts';
import { Mppx, tempo } from 'mppx/client';

const pk = process.env.CLIENT_PRIVATE_KEY as `0x${string}` | undefined;
const paywall = (process.env.PAYWALL_URL || 'http://localhost:8787').replace(/\/$/, '');
const websiteId = process.env.DEMO_WEBSITE_ID;

if (!pk) throw new Error('Set CLIENT_PRIVATE_KEY (a funded Tempo testnet key)');
if (!websiteId) throw new Error('Set DEMO_WEBSITE_ID');

// Globally intercept 402s and pay from this account.
Mppx.create({ methods: [tempo({ account: privateKeyToAccount(pk) })] });

const end = Date.now();
const start = end - 24 * 60 * 60 * 1000; // last 24h
const url = `${paywall}/v1/sites/${websiteId}/stats?startAt=${start}&endAt=${end}`;

console.log(`GET ${url}`);
const res = await fetch(url);
console.log(`status ${res.status}`);
console.log(`receipt: ${res.headers.get('payment-receipt') ?? '(none)'}`);
console.log(JSON.stringify(await res.json(), null, 2));
