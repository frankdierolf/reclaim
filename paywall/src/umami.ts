// Thin client for the Umami backend the proxy resells.
// Holds one service bearer token (from login, or a pre-minted UMAMI_TOKEN),
// and re-logs in automatically on a 401.

import { config } from './config.js';

let token: string | null = config.umami.token || null;

async function login(): Promise<string> {
  if (config.umami.token) return config.umami.token;
  if (!config.umami.username || !config.umami.password) {
    throw new Error('Umami auth not configured: set UMAMI_TOKEN, or UMAMI_USERNAME + UMAMI_PASSWORD');
  }
  const res = await fetch(`${config.umami.baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: config.umami.username, password: config.umami.password }),
  });
  if (!res.ok) {
    throw new Error(`Umami login failed: ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as { token: string };
  token = data.token;
  return token;
}

async function ensureToken(): Promise<string> {
  return token ?? (await login());
}

/**
 * Proxy a GET to the Umami API as the service account.
 * `path` is everything after /api, e.g. `/websites/<id>/stats?startAt=...`.
 * Returns the parsed JSON body and upstream status.
 */
export async function umamiGet(path: string): Promise<{ status: number; body: unknown }> {
  const url = `${config.umami.baseUrl}/api${path}`;
  let bearer = await ensureToken();

  let res = await fetch(url, { headers: { authorization: `Bearer ${bearer}` } });

  // Token expired/invalid → log in once and retry.
  if (res.status === 401) {
    token = null;
    bearer = await login();
    res = await fetch(url, { headers: { authorization: `Bearer ${bearer}` } });
  }

  const text = await res.text();
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: res.status, body };
}
