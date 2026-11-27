# Stage 6 — Caller-price rejection

WORKS: threshold is caller-supplied, execution price is engine-derived..

## What works

- The fill uses `quoteCents` from `marketPrice(market, crop)`, not the stored limit (`market-system.ts:1300-1302,1346-1357`); the notice names both values (`:1371-1372`).
- `IGNORED_SALE_PRICE_ARGS` filters caller sale prices in the generated schema (`markets.ts:113-130`; `input-schema-fallbacks.ts:881-899`) while `place_limit_order.priceCents` is explicitly allowed as a genuine handler arg (`.ts:273`).

## What is broken or missing for an AI agent

- The raw JSON lists `priceCents` for many tools; only the TS filter distinguishes threshold from execution price. A consumer of the raw artifact cannot tell the two apart.

## How to fix

- Rename the limit field in the handler and schema to `limitCents`, and regenerate raw JSON from `fallbackArgKeysFor`.

## Evidence

- Source-verified: `market-system.ts:1300-1302,1346-1357`; `markets.ts:113-130`; `input-schema-fallbacks.ts:256-281,881-899`.

Lens: Limit/stop fills and catalog provenance for base prices may both be dead.

Persona: Seed-1 agent placing limit orders, expecting fills against the engine price path, and checking that base prices trace to a catalog source.
