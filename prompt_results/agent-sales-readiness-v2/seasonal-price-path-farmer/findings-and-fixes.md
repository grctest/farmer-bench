# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = documentation/provenance debt.

## F1 (Medium) — Volatility and mean-reversion are unprovenanced code literals

- **Where:** `src/farmbench/engine/markets.ts` private constants
  `COMMON_DAILY_VOLATILITY = 0.006`, `CROP_DAILY_VOLATILITY = 0.012`,
  `DAILY_MEAN_REVERSION = 0.12`; consumed by `stepMarketPrices`.
- **Observed:** base prices are catalog-backed with `priceProvenance`
  (`scenario.ts` → `createMarketState`), but nothing describes the dispersion
  constants: no catalog row, no provenance id, no calibration band, no agent
  readout. The path's amplitude is therefore uncalibrated even though it is
  deterministic.
- **Fix:** publish the three constants through a named export with a
  `MarketPriceProvenance`-style row (or a `realism` catalog entry), add a
  calibration band in `src/farmbench/validity/calibration.ts#CALIBRATION_BANDS`
  and expose them on `get_market_prices`. Keep values unchanged so hashes stay
  frozen.

## F2 (Low) — Seasonal peak days are provisional with no register row

- **Where:** `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES`
  (`preHarvestPeakDay`, `harvestPeakDay` per crop).
- **Observed:** the docstring says the peaks are provisional code literals;
  catalog crops carry `provenance.economics` but no peak-day field, so the
  pulses are unverifiable against a source.
- **Fix:** add optional `pre_harvest_peak_day`/`harvest_peak_day` to the crop
  catalog schema (`src/farmbench/catalog/schemas.ts#CropCatalogSchema`) and read
  them in `scenario.ts` when constructing profiles, keeping current values as
  fallback.

## F3 (Low) — No committed pulse-timing counterfactual

- **Where:** `docs/reference/scripted-year-baseline.json` lens set;
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Observed:** the 120 published lenses price other seams; none isolates
  "sell at seasonal pulse vs. fixed day". The settlement is real, but the lens's
  claimed edge has no reproducible artifact.
- **Fix:** add a paired lens (same opening, one arm sells corn at its pre-harvest
  peak day, the other at a fixed day) through the existing declarative spec, then
  regenerate the reference artifact with `bun run reference:year`.

## Non-findings (checked, no defect)

- `stepMarketPrices` is idempotent per evening via `lastClose`.
- `sellSpotLot` rejects caller prices unless `priceIsStateDerived`, and
  sample-grade lots always settle at the engine quote.
- `createMarketSystem` has a live tick caller; the close is evening-only.
