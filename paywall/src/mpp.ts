// The MPP (Machine Payments Protocol) payment handler.
// One Tempo `charge` method, configured to land funds in our recipient wallet.

import { Mppx, tempo } from 'mppx/hono';
import { config } from './config.js';

export const mppx = Mppx.create({
  secretKey: config.mppSecretKey,
  methods: [
    tempo.charge({
      testnet: config.tempo.testnet,
      currency: config.tempo.currency,
      decimals: config.tempo.decimals,
      recipient: config.tempo.recipient,
    }),
  ],
});

// Hono middleware that gates a route behind a per-request charge.
// Returns HTTP 402 + challenge until a valid payment credential arrives,
// then attaches a Payment-Receipt header to the response.
export const charge = mppx.charge({ amount: config.price });
