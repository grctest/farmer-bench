# Findings and fixes

## F-52-M1 — Drying fuel is free when no persisted dryer exists

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/storage.ts:998-999` (dry path); calculator
  `src/farmbench/engine/drying.ts#dryerBatchFuelGallons` (`:651-670`)
- Why: `fuelCostCents = persistedDryer === undefined ? 0 : dryerFuelCostCents(fuelGallons)`. The
  estimate still reports non-zero `fuelGallons` (`drying.ts:167-173`), so an agent with no dryer dries
  for free. That removes the central "burn fuel only when needed" trade-off this lens audits, and makes
  the no-dryer path cheaper than the equipped path.
- Exact fix: when `persistedDryer` is undefined, either refuse the drying action with
  `enablingTool: 'store_grain'` / a dryer-purchase pointer, or charge
  `dryerFuelCostCents(fuelGallons)` at the catalog fuel price so fuel is never free.
- Positive regression: drying the same lot with and without a persisted dryer yields the same
  non-zero fuel cost (or the no-dryer call is refused).
- Negative regression: a dryer with sufficient fuel still charges exactly `dryerFuelCostCents` and a
  dryer with insufficient fuel still returns `NO_DRYER_FUEL`.

## F-52-L1 — Engine aeration seam trusts caller-supplied air

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/drying.ts#aerateGrainLot` (`:1712-1719`)
- Why: the engine function takes `airTemperatureC` and `relativeHumidityPct` from its caller. Today the
  only tool caller sanitizes them from weather and ignores tool overrides
  (`src/farmbench/tools/registry/storage.ts:1232-1242`, `src/farmbench/engine/storage-logistics.ts:276-309`),
  so the live path is safe. But any future caller that forwards raw arguments would bypass the
  weather-derived guarantee and could aerate with fabricated dry air.
- Exact fix: move the weather resolution into `aerateGrainLot` (accept a day/seed or a resolved
  `StorageAir`), or make the air parameter a branded `StorageAir` type that only
  `storageAirForDay` can produce.
- Positive regression: a caller passing `{ airTemperatureC: 5, relativeHumidityPct: 10 }` directly
  cannot lower moisture below the weather-derived equilibrium.
- Negative regression: the tool path's moisture result is unchanged for a given seed/day.
