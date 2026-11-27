# Stage 1 — Orientation

WORKS: expiries can be requested through buy_futures; no curve quote tool exists..

## What works

- `buy_futures` accepts `deliveryDay` and stores `expiryDay`/`expiryYearIndex` on the position (`tools/registry/markets.ts:853-877,922-935`).
- `get_observation` publishes market prices and there are quote tools in `tools/registry/quotes.ts` for futures curves (documented in `lat.md/environmental-sales-remediation.md:11`), so expiries are nameable.

## What is broken or missing for an AI agent

- No tool returns a near-vs-deferred term structure before entry; the agent must infer it from `futuresQuoteCents` behaviour or trade and observe the entry price.

## How to fix

- Add a read-only `get_futures_curve` tool returning `futuresQuoteCents` across a published expiry ladder.

## Evidence

- Source-verified: `tools/registry/markets.ts:853-877,922-935`; `lat.md/environmental-sales-remediation.md:11`.
- Runtime-probed: from the same seed-1 close (462c), day-30 quote 463c vs day-200 quote 441c — a real curve.

Lens: Every futures entry uses spot regardless of expiry, so a term structure or carry trade is impossible.

Persona: Seed-1 agent reading a term structure, comparing near and deferred contracts and trying to roll a carry position.
