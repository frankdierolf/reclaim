// Autonomous analytics agent: pays for a fresh stats query on an interval,
// no human in the loop. The agent-economy pitch as a terminal demo.
//
//   CLIENT_PRIVATE_KEY=0x.. DEMO_WEBSITE_ID=<id> npm run agent
//   (optional) AGENT_INTERVAL_MS=5000 PAYWALL_URL=https://pay-analytik.sbbnev.com

import { privateKeyToAccount } from 'viem/accounts';
import { Mppx, tempo } from 'mppx/client';

const pk = process.env.CLIENT_PRIVATE_KEY as `0x${string}` | undefined;
const paywall = (process.env.PAYWALL_URL || 'http://localhost:8787').replace(/\/$/, '');
const websiteId = process.env.DEMO_WEBSITE_ID;
const interval = Number(process.env.AGENT_INTERVAL_MS || '5000');

if (!pk) throw new Error('Set CLIENT_PRIVATE_KEY (a funded Tempo testnet key)');
if (!websiteId) throw new Error('Set DEMO_WEBSITE_ID');

const account = privateKeyToAccount(pk);
const client = Mppx.create({ methods: [tempo({ account })], polyfill: false });

console.log(`🤖 agent ${account.address} buying ${paywall} every ${interval}ms\n`);

let n = 0;
async function tick() {
  const end = Date.now();
  const url = `${paywall}/v1/sites/${websiteId}/stats?startAt=${end - 86400000}&endAt=${end}`;
  const t0 = Date.now();
  try {
    const res = await client.fetch(url);
    const data: any = await res.json();
    const rcpt = res.headers.get('payment-receipt');
    let ref = '';
    if (rcpt) {
      try {
        ref = JSON.parse(Buffer.from(rcpt, 'base64').toString('utf8')).reference?.slice(0, 12) ?? '';
      } catch {}
    }
    console.log(
      `#${++n} ✓ ${res.status} in ${Date.now() - t0}ms · ` +
        `${data.pageviews} pv / ${data.visitors} visitors · tx ${ref}…`,
    );
  } catch (e: any) {
    console.log(`#${++n} ✕ ${e.message}`);
  }
}

await tick();
setInterval(tick, interval);
