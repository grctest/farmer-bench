# Stage 3 — Reference move

The persona's signal is the deviation of the corn reference from its base. This stage verifies that `commodityReferenceMovePct` actually consumes a real, seeded evening close rather than a decorative constant. The core computation is genuine and wired to the market system, but its denominator is a hard-coded provisional profile, it silently returns zero when market state is absent, and it keys only on corn.

## What works

- `commodityReferenceMovePct` (`src/farmbench/engine/input-market.ts:59-72`) returns `((marketPriceCents − profileBaseCents) / profileBaseCents) × 100`, with explicit guards for non-finite inputs, non-positive base, and non-positive price (`:63-70`). It is not a stub.
- Its live caller (`input-market.ts:616-623`) feeds it `state.market.pricesCents['corn']` and `state.market.priceProfiles?.['corn']?.basePriceCents`. Those are the engine's real market values, not caller-supplied numbers. [[lat.md/events-markets#Markets and prices]]
- The reference is a seeded **evening close**: `stepMarketPrices` (`src/farmbench/engine/markets.ts:253-322`) refuses all non-evening phases (`:266`), skips duplicate closes (`:267`), and advances each crop with seeded common and crop shocks plus a seasonal factor (`:272-315`), returning `lastClose` (`:317-321`). `marketPrice` (`markets.ts:325-327`) reads the resulting `pricesCents`. `market-system.ts:129-135` calls `stepMarketPrices`, and `createMarketSystem` is wired into the season at `src/farmbench/engine/systems.ts:176`. [[lat.md/simulation#Determinism]] [[lat.md/simulation#Tick ordering]]
- The move reaches the agent's decision indirectly but truthfully: it is rounded and echoed as `commodityMovePct` in the `order_input` result (`input-market.ts:837`).

## What is broken or missing for an AI agent

- **F-03 — the base is uncalibrated, not the published calibrated reference.** `commodityReferenceMovePct`'s denominator comes from `priceProfiles['corn'].basePriceCents`, which `createMarketState` seeds from the hard-coded `DEFAULT_PRICE_PROFILES` (`markets.ts:196`). `FSA_CALIBRATED_REFERENCE_CENTS.corn = 442` (`src/farmbench/engine/calibrated-finance.ts:219-224`) is never used here. The catalog-domains doc calls catalogs "the project's data contract: every balance number and price ultimately comes from here" ([[lat.md/catalog-domains]]), yet this reference bypasses them. [[lat.md/validity#Calibration and performance]]
- **F-06 — silent zero reference.** If `state.market` is undefined, the caller passes `0` for both price and base (`input-market.ts:616-619`) and the guard at `:70` returns `0`; the whole commodity leg disappears with no rejection, notice, or observation. A hand-built or migrated state without a market seam silently loses the persona's edge.
- **Corn-only reference.** The helper is generic but the caller hard-codes `'corn'` (`input-market.ts:621-622`), so soybean/wheat rallies cannot move any input quote even though `MACRO_COUPLING_BETAS` is keyed by input index, not by crop. An agent "tracking commodity moves" can act on only one of them.

## How to fix

1. Source `basePriceCents` from the validated market catalog (the `loadMarketCatalog` path named in [[lat.md/catalog-domains#Products, markets, and finance]]) instead of hard-coded `DEFAULT_PRICE_PROFILES`, and add a calibration band for `commodityReferenceMovePct` under the `[[lat.md/validity#Calibration and performance]]` sweeps.
2. Return a structured `{ movePct, referenceCents, baseCents, source }` or emit a `MARKET_REFERENCE_MISSING` rejection/notice when the market seam is absent, instead of coercing to zero.
3. Generalise the caller to map each `price_index` to its benchmark commodity (corn, soybean, wheat) and derive a per-index move; keep corn as the documented default for the existing four indices if that is the intended scope.

## Evidence

`input-market.ts:59-72,616-623,837`; `markets.ts:192-223,253-327`; `market-system.ts:129-135`; `systems.ts:176`; `calibrated-finance.ts:219-224`. Runtime seeded probe unavailable (environment EIO), see folder README.
