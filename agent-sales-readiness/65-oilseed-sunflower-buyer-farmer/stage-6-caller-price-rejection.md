# Stage 6 — Caller-price rejection

A forged caller-supplied price or unit must be rejected in favour of the engine-derived ¢/lb quote. The engine quote is authoritative and unit fields are not read from caller input, but the ignored report is silent on ordinary paths.

## What works

- `IGNORED_SALE_PRICE_ARGS` (`markets.ts:105-117`) includes `priceCents`, `price`, `priceCentsPerUnit`, `unitPriceCents`, `markCents` and `underlyingPriceCents`; `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts:251-259`) merges these so the schema registers them as non-authoritative.
- `settledLotPriceCents` (`market-sale-paths.ts:123-208`) derives `marketPriceCentsPerUnit` from state (`markets.ts:610,625`) and caps book value by the graded quote (`:184-198`); a caller number cannot enter.
- `sell_direct` derives `basePrice` from `marketPrice(...)` or catalog base price (`market-channels.ts:733-739`) and computes `channelPrice` with `directSalePriceCents` (`:760-764`).
- `specialtyMarketToolEntries` echoes caller price/identity aliases in `ignoredArgs` at `markets-specialty.ts:1203-1242`, the strongest named rejection surface.

## What is broken or missing for an AI agent

- `sell_spot` and ordinary `sell_direct` do not echo ignored aliases (`market-channels.ts:889`, `markets.ts:663` onward), so a forged `unit: 'bunch'` or `priceCentsPerUnit` is silently dropped.
- `unit` is not in any ignored-alias set; a caller `unit` alias is not reported even though it is never read.
- No explicit `UNIT_MISMATCH` result code exists, so the persona's forged-unit probe receives a generic rejection or no report at all.
- The engine quote being bushel-denominated (`markets.ts:227-231`) means the agent cannot independently confirm that the engine used a ¢/lb quote.

## How to fix

1. Echo `ignoredArgs` on every sale result with the engine-derived price and unit.
2. Add `unit`, `unitId`, `pricePerUnit` to `IGNORED_SALE_PRICE_ARGS` (`markets.ts:105-117`) and a named `UNIT_MISMATCH` code.
3. Publish the payable unit in `SpotLotQuote` (`markets.ts:580-590`) so the quote is self-describing.

## Evidence

- `src/farmbench/engine/markets.ts:105-117,580-660`; `tools/input-schema-fallbacks.ts:251-259`; `engine/market-sale-paths.ts:123-208`; `tools/registry/market-channels.ts:733-739,760-764,889`; `tools/registry/markets-specialty.ts:1203-1242`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sell_spot', { lotId: '<oilseed-lot>', quantity: 100, priceCentsPerUnit: 999999, unit: 'bunch' })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: engine quote used, no ignored report. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
