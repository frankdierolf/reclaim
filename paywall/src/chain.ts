// Minimal read-only Tempo chain helpers (raw JSON-RPC, no extra deps).
// Used by the demo to show real on-chain balances / settlement.

import { config } from './config.js';

const RPC = config.tempo.testnet
  ? 'https://rpc.moderato.tempo.xyz'
  : 'https://rpc.tempo.xyz';

export const EXPLORER = config.tempo.testnet
  ? 'https://explore.testnet.tempo.xyz'
  : 'https://explore.tempo.xyz';

async function rpc(method: string, params: unknown[]): Promise<any> {
  const res = await fetch(RPC, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  const j = (await res.json()) as { result?: any; error?: { message: string } };
  if (j.error) throw new Error(`${method}: ${j.error.message}`);
  return j.result;
}

// ERC-20/TIP-20 balanceOf(address) -> display units (token has `decimals`)
export async function tokenBalance(address: string): Promise<number> {
  const data = '0x70a08231' + address.toLowerCase().replace(/^0x/, '').padStart(64, '0');
  const hex = await rpc('eth_call', [{ to: config.tempo.currency, data }, 'latest']);
  return Number(BigInt(hex)) / 10 ** config.tempo.decimals;
}

export function txUrl(hash: string): string {
  return `${EXPLORER}/tx/${hash}`;
}
