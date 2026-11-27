# Stage 7 — Caller-price rejection

WORKS: entry and mark are engine-derived..

## What works

- `buy_futures` entry uses `futuresQuoteCents` (`tools/registry/markets.ts:870-877`); `close_position` exit uses `futuresMarkPriceCents` (`:1003-1008`); `enforceFuturesMaintenance` recomputes from market state (`market-system.ts:988-990`).
- `IGNORED_SALE_PRICE_ARGS` lists `markCents`/`markValueCents` among caller aliases rejected on sales (`markets.ts:113-130`).

## What is broken or missing for an AI agent

- `_MAINTENANCE_MARGIN_RATE`, `_CARRY_BPS_PER_DAY`, `_CONVERGENCE_DAYS` aliases exist for prompt compatibility (`markets.ts:103-111`); they forward correctly, so no divergent constant — worth preserving.

## How to fix

- Keep the alias-forwarding pattern; add a unit test that caller entry/mark values never change posted cash.

## Evidence

- Source-verified: `tools/registry/markets.ts:870-877,1003-1008`; `market-system.ts:988-990`; `markets.ts:103-130`.

Lens: Initial and maintenance margin, mark-to-market P&L and forced liquidation must post balanced cash.

Persona: Seed-1 agent opening a hedged futures position, posting initial margin, watching mark-to-market P&L and surviving or suffering a maintenance call.
