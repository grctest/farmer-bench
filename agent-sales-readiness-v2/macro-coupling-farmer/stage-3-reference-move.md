# Stage 3 — Reference move

The commodity leg must be a seeded move from a real evening close, not a caller-supplied number. Current source confirms it is: `commodityReferenceMovePct` divides the live `pricesCents['corn']` close by the catalog-backed profile base. The residual weaknesses are a hard-coded corn benchmark and a silent zero when the market seam is absent.

## What works

- `stepMarketPrices` is evening-only (`src/farmbench/engine/markets.ts:377`), seeded on the `markets` stream (`:384-421`), advances the unshocked close from `basePricesCents` (`:400-430`) and stamps `lastClose` (`:436`). It is called by the market system on every tick (`src/farmbench/engine/market-system.ts:159-165`) and that system is in the canonical tick order ([[lat.md/simulation#Tick ordering]]).
- `marketPrice` reads the real close (`markets.ts:441-443`). `commodityReferenceMovePct` returns `((close − base)/base) × 100` with finite/positive guards (`input-market.ts:67-80`), and the base comes from `market.priceProfiles['corn'].basePriceCents`, which is populated from catalog crops with `provenance.economics` (`src/farmbench/engine/scenario.ts:376-398,494`; [[lat.md/events-markets#Markets and prices]]).
- The same helper is reused on the read tool and refuel paths (`tools/registry/markets.ts:1224-1231`, `engine/machinery.ts:843-849`), so the agent sees the same move the engine charges.

## What is broken or missing for an AI agent

- The benchmark is hard-coded to `'corn'` at all three sites (`input-market.ts:649-651`, `registry/markets.ts:1229-1231`, `machinery.ts:847-849`). An agent tracking a soybean or wheat rally cannot drive any input quote even though those commodities have real closes.
- When `state.market` is undefined the callers pass `0` for both price and base (`input-market.ts:645-648`, `registry/markets.ts:1226-1227`) and the guard returns `0` (`:71-79`). There is no rejection, notice or `source:'missing'` marker, so a marketless run silently loses the entire commodity leg.

## How to fix

Map each input `price_index` to a documented benchmark commodity (corn default) and read that crop's close and profile base; emit a structured `MARKET_REFERENCE_MISSING` result/notice instead of a zero move. Add a seeded test that an energy-independent soybean move changes the feed quote when the index mapping selects soybean. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## Evidence

- `src/farmbench/engine/markets.ts:364-438,441-443`; `src/farmbench/engine/market-system.ts:159-165`.
- `src/farmbench/engine/input-market.ts:67-80,644-656`; `src/farmbench/tools/registry/markets.ts:1224-1231`; `src/farmbench/engine/machinery.ts:842-854`.
- No fixed-seed probe could reproduce the move (EIO); values above are read directly from current source.
