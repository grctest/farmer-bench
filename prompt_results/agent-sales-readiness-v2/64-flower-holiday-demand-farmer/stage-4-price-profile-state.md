# Stage 4 - Price profile state: does `createMarketState` carry flower base price and volatility from catalog provenance?

**Status: works for the base price; volatility and peak days are still hard-coded literals (F-09).**

## Probe

```sh
# from /workspace/farmer-bench
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/probes/probe-64-flower-holiday.ts
```

- Fixed seed: `'1'` (the provenance read has no randomness).
- Observed ledger delta: none - state construction only.
- Captured output: `probes/probe-64-flower-holiday.seed1.out`.

```
PROBE provenance {
  cutFlowers: {
    sourceId: "catalog:cut_flowers#provenance.economics",
    sourceLabel: "Catalog crop economics",
    confidence: "low",
    citation: "catalog/data/crops/cut_flowers.json#provenance.economics",
  },
}
PROBE seasonal-factor { cutFlowersProfile: { basePriceCents: 650, preHarvestPeakDay: 45, harvestPeakDay: 250, unit: "bunch" } }
```

## What works

- `createMarketState` (`src/farmbench/engine/markets.ts#createMarketState`, lines 484-524) starts from `DEFAULT_PRICE_PROFILES` and then overrides each supplied crop's `basePriceCents` from catalog data (lines 491-506). In a normal run `scenario.ts` supplies those values from every crop's `base_price` (`src/farmbench/engine/scenario.ts` lines 643-650, excluding `acre`-priced and `corn_early`), and supplies provenance from `provenance.economics` (lines 652-674) before constructing the market at line 781.
- `cut_flowers.json` publishes `base_price: { amount_cents: 650, unit: "bunch" }` with `provenance.economics = { source: "estimate", confidence: "low" }`, so the 650c quote and the `bunch` unit are catalog truth, not a code literal, in a normal run.
- `marketPriceProvenance` (`markets.ts` lines 530-538) reports that row and is consumed by the sales observation (`src/farmbench/engine/observe-views.ts` line 1353, `priceSourceId`).
- The unit derivation is single-source: `marketPriceUnit` (`markets.ts` lines 320-332) reads profile unit → `MARKET_PRICE_UNITS` → flower contract, and `marketPriceForLot` fails closed to 0 on a unit mismatch (lines 656-663).

## What is broken or missing

1. **Volatility and mean reversion are private code literals.** `COMMON_DAILY_VOLATILITY` 0.006, `CROP_DAILY_VOLATILITY` 0.012, `DAILY_MEAN_REVERSION` 0.12, `PRE_HARVEST_PREMIUM` 0.04 and `HARVEST_DISCOUNT` 0.1 (`markets.ts` lines 476-480) are not catalog data, not in `PROVISIONAL_REGISTER` and not in the source register. The flower profile's behavior is therefore uncalibrated and unprovenanced even though its base price is catalog-backed.
2. **Peak days remain code literals.** `preHarvestPeakDay: 45` / `harvestPeakDay: 250` for `cut_flowers` are in `DEFAULT_PRICE_PROFILES` (lines 437-448), and `createMarketState` keeps them when it overrides the base price (line 505 spreads the existing profile). The catalog has no seasonal-shape field, so a catalog edit cannot move the pulse.
3. **`BASE_PRICES_CENTS` has no live caller.** `markets.ts` lines 458-464 derive it from `DEFAULT_PRICE_PROFILES`, but a search of `src/farmbench/` finds only its own definition and the citation string in `MARKET_BASE_PRICE_FALLBACK_PROVENANCE`. It is a second, dead copy of the base-price table; `stepMarketPrices` reads `DEFAULT_PRICE_PROFILES` directly.
4. The fallback provenance row (`MARKET_BASE_PRICE_FALLBACK_PROVENANCE`, lines 467-474) is only used when a caller supplies no provenance (lines 516, 536). In a normal run it is not the flower row - the catalog row above is.

## Source symbols inspected

- `src/farmbench/engine/markets.ts#createMarketState`, `#marketPriceProvenance`, `#marketPriceUnit`, `#DEFAULT_PRICE_PROFILES`, `#BASE_PRICES_CENTS`, `#MARKET_BASE_PRICE_FALLBACK_PROVENANCE`
- `src/farmbench/engine/scenario.ts#buildStartingState` (market base price block, lines 643-674, 781)
- `src/farmbench/catalog/data/crops/cut_flowers.json`
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`
- `src/farmbench/engine/state/invariants.ts` (profile bounds, lines 1709-1714)

## Fix

- Move the seasonal shape into the catalog (or at minimum register every literal in `PROVISIONAL_REGISTER` with a tolerance and a source-register row): `pre_harvest_peak_day`, `harvest_peak_day`, `daily_volatility`, `mean_reversion`, `pre_harvest_premium`, `harvest_discount`.
- Delete `BASE_PRICES_CENTS` or make it the only fallback table consumed by `stepMarketPrices`; today it is dead duplicate data.
