# Stage 7 — Caller price

A caller-supplied price must be rejected in favour of the engine-published price and reported as ignored. The finished-good route does this; the flower product gap means there is nothing to protect yet.

## What works

- `FINISHED_GOOD_PRICE_ARGS` (`tools/registry/markets.ts:95-100`) lists `price`, `priceCents`, `price_cents`, `priceCentsPerKg`, `pricePerKg`, `unitPriceCents`. The sale entry filters caller keys with this set at `:669-681` and returns them in `ignoredArgs`.
- `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:105-117`) and `PRODUCT_PRICE_ARGS` are merged into `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts:251-259`), so the schema layer keeps those keys expressible but non-authoritative.
- The authoritative price is `finishedGoodPriceCentsPerKg(product)` (`markets.ts:123`), a function only of the product id and `PROCESSING_LINES` (`value-added-processing.ts:145-153`); no caller value reaches it.
- `sell_direct` also echoes ignored price keys for finished goods (`market-channels.ts:546-548,889`).

## What is broken or missing for an AI agent

- The rejection is only observable *after* a successful sale; `UNKNOWN_PRODUCT` (`:124-126`) short-circuits before `ignoredArgs` is built for a flower id, so a forged flower price produces no named rejection at all.
- On the ordinary (`non-finished`) `sell_direct` path, `ignoredArgs` is omitted (`market-channels.ts:889`), so a caller price on a raw flower lot would be silently ignored (shared finding with scenario 59).
- `PRODUCT_PRICE_ARGS` includes some keys not in `FINISHED_GOOD_PRICE_ARGS`; the two sets are maintained separately (`markets.ts:95-100`, `engine/markets.ts:105-117`), so a new caller alias could be honoured on one path and reported on another.

## How to fix

1. Return `ignoredArgs` even on `UNKNOWN_PRODUCT` by moving the filter (`markets.ts:669-681`) ahead of the price lookup at `:123`.
2. Unify on `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts:251-259`) as the single alias registry and derive both handler sets from it.
3. Echo ignored prices unconditionally on `sell_direct` (`market-channels.ts:889`).

## Evidence

- `src/farmbench/tools/registry/markets.ts:95-100,123-126,669-681`; `engine/markets.ts:105-117`; `tools/input-schema-fallbacks.ts:251-259`; `tools/registry/market-channels.ts:546-548,889`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sell_finished_good', { product: 'processed_cheese', quantity: 1, priceCentsPerKg: 999999 })` as the analogue. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: engine price at `markets.ts:123` used and `ignoredArgs: ['priceCentsPerKg']` returned. [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]
