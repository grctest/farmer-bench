# Stage 7 — Caller-price rejection

A forged caller-supplied close must be rejected in favour of the engine quote, with the attempted aliases reported as ignored. The engine quote is authoritative; the ordinary report is silent.

## What works

- `IGNORED_SALE_PRICE_ARGS` (`markets.ts:105-117`) includes `underlyingPriceCents`, `markCents` and `markValueCents`, which are exactly the aliases a caller would use to forge a close. `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts:251-259`) merges them with finished-good and product price aliases so the schema keeps them expressible but non-authoritative.
- `settledLotPriceCents` (`market-sale-paths.ts:123-208`) takes `marketPriceCentsPerUnit` from engine state (`markets.ts:610,625,647`) and caps book value by the graded quote (`:184-198`); no caller price enters the calculation.
- `sell_direct` derives `basePrice` from `marketPrice(...)` or catalog base price (`market-channels.ts:733-739`) and echoes `ignoredArgs` for finished goods (`:546-548,889`).
- The market close itself comes from `stepMarketPrices` under a fixed seed (`markets.ts:378-452`); a caller cannot set `state.market.pricesCents` through a sale tool.

## What is broken or missing for an AI agent

- `sell_direct` omits `ignoredArgs` on the ordinary crop branch (`market-channels.ts:889`), so a forged `underlyingPriceCents` is silently dropped rather than named.
- A caller `priceCentsPerUnit` alias on `sell_spot` is not echoed in the result (`markets.ts:663` onward), even though it is in `IGNORED_SALE_PRICE_ARGS`.
- There is no named `IGNORED_CALLER_CLOSE` rejection; the agent cannot quote the attempted alias in its trace.
- With no flower channel, the persona's forged-close probe cannot be executed (`UNKNOWN_CHANNEL` at `market-channels.ts:343-349`).

## How to fix

1. Echo `ignoredArgs` on every sale result including early rejections (`market-channels.ts:889`, `markets.ts:663` onward).
2. Add a named `IGNORED_CALLER_PRICE` field with the engine-derived close for transparency.
3. Keep a single alias registry (`REJECTED_PRICE_ARG_KEYS`, `input-schema-fallbacks.ts:251-259`) and derive all handler sets from it.

## Evidence

- `src/farmbench/engine/markets.ts:105-117,610-660`; `tools/input-schema-fallbacks.ts:251-259`; `engine/market-sale-paths.ts:123-208`; `tools/registry/market-channels.ts:546-548,733-739,889`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sell_direct', { channel: 'direct_csa', crop: 'pumpkin', quantity: 10, underlyingPriceCents: 999999 })` as the analogue. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: engine quote used at `market-channels.ts:760-776`, no ignored report. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
