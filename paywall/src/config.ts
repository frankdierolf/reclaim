// Central env config. Fails loud on the few values that must be present.

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

function optional(name: string, fallback: string): string {
  return process.env[name] || fallback;
}

export const config = {
  port: Number(optional('PORT', '8787')),
  price: optional('PRICE', '0.001'),
  // Server-side signing secret for MPP challenges/credentials.
  mppSecretKey: required('MPP_SECRET_KEY'),

  tempo: {
    testnet: optional('TEMPO_TESTNET', 'true') !== 'false',
    currency: optional('TEMPO_CURRENCY', '0x20c0000000000000000000000000000000000001'),
    decimals: Number(optional('TEMPO_DECIMALS', '6')),
    recipient: required('TEMPO_RECIPIENT') as `0x${string}`,
  },

  umami: {
    baseUrl: optional('UMAMI_BASE_URL', 'https://analytik.sbbnev.com').replace(/\/$/, ''),
    username: process.env.UMAMI_USERNAME || '',
    password: process.env.UMAMI_PASSWORD || '',
    token: process.env.UMAMI_TOKEN || '',
  },

  // Default website the /demo page buys stats for.
  demoWebsiteId: optional('DEMO_WEBSITE_ID', '79256950-5305-4fe0-aaf9-7eaa217f5878'),
} as const;
