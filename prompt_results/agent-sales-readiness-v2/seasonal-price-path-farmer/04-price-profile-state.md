# Stage 4 — Price profile state

**Question:** does `createMarketState` carry base price and volatility from
catalog provenance, or from hard-coded constants?

## What the source shows

- `src/farmbench/engine/markets.ts#createMarketState(basePricesCents, provenance)`
  starts from `DEFAULT_PRICE_PROFILES`, overrides each supplied crop's
  `basePriceCents` (rejecting non-safe-integer or non-positive cents), and fills
  `priceProvenance` per crop from the caller's map or
  `MARKET_BASE_PRICE_FALLBACK_PROVENANCE`.
- The live opening passes catalog values: `src/farmbench/engine/scenario.ts`
  builds `marketBasePrices` from `crop.base_price.amount_cents`, skips crops with
  no price / acre unit / `corn_early`, and builds provenance rows
  `catalog:<crop>#provenance.economics` with the catalog's confidence. It calls
  `createMarketState(marketBasePrices, marketBasePriceProvenance)`.
- Volatility and reversion are **not** parameters: `COMMON_DAILY_VOLATILITY`,
  `CROP_DAILY_VOLATILITY` and `DAILY_MEAN_REVERSION` are module-private literals
  consumed directly by `stepMarketPrices`. Nothing in the catalog or the
  provenance register describes them.

## Verdict

**Half-works.** Base price: catalog-backed with provenance (source-verified).
Volatility/reversion: hard-coded constants with no provenance row, no
calibration band and no agent-visible tag. This is the named suspect seam and it
is confirmed (finding F1).

## Evidence

Source-verified: `markets.ts#createMarketState`, `scenario.ts` (lines 643-664,
781), `markets.ts#stepMarketPrices`; `lat.md/catalog-domains.md` provenance rules.
