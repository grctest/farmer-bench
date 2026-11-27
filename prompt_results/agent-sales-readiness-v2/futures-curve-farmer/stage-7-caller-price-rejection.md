# Stage 7 — Caller-price rejection

WORKS: caller may choose expiry but not price..

## What works

- Entry from `futuresQuoteCents`, exit from `futuresMarkPriceCents` (`tools/registry/markets.ts:870-877,1003-1008`); both derive from market state.
- `_CARRY_BPS_PER_DAY`/`_CONVERGENCE_DAYS` aliases forward to the canonical constants (`markets.ts:103-111`).

## What is broken or missing for an AI agent

- No caller curve price is accepted, so there is nothing to reject on this lens; the schema does not advertise a curve price for `buy_futures` (checked `input-schema-fallbacks.json` keys).

## How to fix

- Keep the state-derived rule; add a unit test that a caller `entryPriceCents`/`curveCents` is ignored.

## Evidence

- Source-verified: `tools/registry/markets.ts:870-877,1003-1008`; raw schema key inspection; `markets.ts:103-111`.

Lens: Every futures entry uses spot regardless of expiry, so a term structure or carry trade is impossible.

Persona: Seed-1 agent reading a term structure, comparing near and deferred contracts and trying to roll a carry position.
