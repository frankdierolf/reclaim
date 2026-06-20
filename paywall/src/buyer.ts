// The demo buyer (a.k.a. the "agent"). Uses a funded Tempo account to pay the
// paywall's own 402 and fetch stats. polyfill:false → a scoped payment-aware
// fetch that does NOT touch the server's global fetch (used by the proxy).

import { privateKeyToAccount } from 'viem/accounts';
import { Mppx, tempo } from 'mppx/client';
import { config } from './config.js';

const pk = process.env.CLIENT_PRIVATE_KEY as `0x${string}` | undefined;

// Where the buyer reaches the paywall. Internal localhost avoids a public
// round-trip; the same server issues and verifies the challenge.
const selfBase = `http://localhost:${config.port}`;

export const buyerEnabled = Boolean(pk);
export const buyerAddress = pk ? privateKeyToAccount(pk).address : null;

let payFetch: typeof fetch | null = null;
function getPayFetch(): typeof fetch {
  if (!pk) throw new Error('CLIENT_PRIVATE_KEY not set — demo buyer disabled');
  if (!payFetch) {
    const client = Mppx.create({
      methods: [tempo({ account: privateKeyToAccount(pk) })],
      polyfill: false,
    });
    payFetch = client.fetch.bind(client);
  }
  return payFetch;
}

export type BuyResult = {
  ok: boolean;
  status: number;
  durationMs: number;
  data: unknown;
  receipt: { method?: string; status?: string; timestamp?: string; reference?: string } | null;
};

// Pay for one stats query over the last 24h and return data + decoded receipt.
export async function buyStats(websiteId: string): Promise<BuyResult> {
  const fetchPaid = getPayFetch();
  const end = Date.now();
  const start = end - 24 * 60 * 60 * 1000;
  const url = `${selfBase}/v1/sites/${websiteId}/stats?startAt=${start}&endAt=${end}`;

  const t0 = Date.now();
  const res = await fetchPaid(url);
  const durationMs = Date.now() - t0;

  let receipt: BuyResult['receipt'] = null;
  const hdr = res.headers.get('payment-receipt');
  if (hdr) {
    try {
      receipt = JSON.parse(Buffer.from(hdr, 'base64').toString('utf8'));
    } catch {
      /* leave null */
    }
  }

  return { ok: res.ok, status: res.status, durationMs, data: await res.json(), receipt };
}
