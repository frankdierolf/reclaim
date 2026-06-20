# Reclaim

**Pay-per-query analytics over the [Machine Payments Protocol](https://mpp.dev).**
Sell any website's analytics to AI agents, per request, in stablecoin — settled on
[Tempo](https://tempo.xyz). The people who *generate* the data get paid, not Google.

> A submission for the **Tempo MPP Hackathon** at **Futura Camp**, Berlin.

**[▶ Live demo](https://mpp.sbbnev.com/demo)** · **[The idea](https://futura.sbbnev.com)** · **[The paywall API](https://mpp.sbbnev.com)** · **[The source site](https://sbbnev.com)**

---

## The problem

Every website quietly records who shows up, when, and what they care about. On the big
platforms that data is worth billions. On a small club, forum, or hobby site it's worth
nothing — because nobody ever built the owner a way to sell it. So it leaks to ad networks
for free, and the people who actually made the data never see a cent. Meanwhile an AI agent
researching a niche can't *buy* that ground-truth data anywhere.

## The solution

Put a **micropayment paywall in front of the analytics.** A buyer — human or agent — asks
for a site's stats, gets an **HTTP 402 Payment Required**, pays a fraction of a cent in
stablecoin, and gets the data back. Payment replaces the login: no account, no API key, no
invoice. Sub-cent pricing makes per-query data deals viable for the first time, and the site
owner gets paid on every request.

## How we did it

```
  agent / human
       │  GET /v1/sites/:id/stats
       ▼
  ┌───────────────────────────────┐    402 Payment Required
  │  paywall  (Hono + mppx)        │ ──▶  challenge: 0.001 pathUSD
  │                                │ ◀──  credential (signed tx on Tempo)
  └───────────────┬───────────────┘
                  │  payment verified · Payment-Receipt
                  ▼
  ┌───────────────────────────────┐
  │  Umami  (self-hosted)          │ ──▶  real analytics JSON
  └───────────────────────────────┘
        every query = a real on-chain stablecoin micropayment
```

A small [Hono](https://hono.dev) service wraps an existing [Umami](https://umami.is)
instance. The [`mppx`](https://github.com/wevm/mppx) SDK issues the 402 challenge and
verifies the payment; on success the service proxies to Umami (with a read-only token) and
returns the stats plus a receipt. The same service ships a **live demo** where an autonomous
agent pays its own paywall, so you can watch the full 402 → pay → receipt → data loop happen
on-chain. Everything is self-hosted on Coolify behind Traefik.

## Project structure

```
reclaim/
├── paywall/                  # The product — an HTTP-402 paywall over Umami
│   ├── src/
│   │   ├── server.ts         # Hono app: routes, the 402 gate, the demo
│   │   ├── mpp.ts            # MPP payment setup (Tempo charge via mppx)
│   │   ├── umami.ts          # Reads real stats from the Umami backend
│   │   ├── buyer.ts          # The demo "agent" that pays the paywall
│   │   ├── chain.ts          # Tempo RPC — balances + explorer links
│   │   ├── config.ts         # Environment config
│   │   └── demo.html         # The live demo page
│   ├── client/pay.ts         # One-shot CLI buyer
│   ├── agent/loop.ts         # Autonomous buyer (pays on a loop)
│   ├── .env.example          # Copy to .env, fill in, go
│   └── Dockerfile
├── site/                     # The submission landing page (static)
│   ├── index.html            # The whole page — copy, inline SVG, motion
│   └── Dockerfile            # nginx
├── README.md
└── LICENSE                   # MIT
```

## Run it locally

```bash
cd paywall
cp .env.example .env          # set TEMPO_RECIPIENT, the Umami creds, MPP_SECRET_KEY
npm install
npm run dev                   # paywall + demo → http://localhost:8787/demo
```

A bare `curl http://localhost:8787/v1/sites/<id>/stats` returns **402** with the challenge —
that's the paywall working. To actually pay (from a funded Tempo testnet wallet):

```bash
CLIENT_PRIVATE_KEY=0x… DEMO_WEBSITE_ID=<id> npm run pay     # one query
CLIENT_PRIVATE_KEY=0x… DEMO_WEBSITE_ID=<id> npm run agent   # buy on a loop
```

## Built with

`TypeScript` · `Hono` · [`mppx`](https://github.com/wevm/mppx) (MPP SDK) · `viem` · HTTP **402** ·
**Tempo** (pathUSD) · **Umami** · `nginx` · `Docker` · `Coolify`

<details>
<summary>Tempo testnet reference</summary>

| | |
|---|---|
| Chain ID | `42431` (Moderato) |
| RPC | `https://rpc.moderato.tempo.xyz` |
| Explorer | `https://explore.testnet.tempo.xyz` |
| Faucet | `curl -X POST https://docs.tempo.xyz/api/faucet -d '{"address":"0x.."}'` |
| pathUSD | `0x20c0000000000000000000000000000000000000` |
| Gas | none — fees are paid in stablecoin |

</details>

## License

[MIT](./LICENSE) © 2026 Frank Dierolf
