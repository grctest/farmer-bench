# Findings and fixes

Severity-ranked. Source-only evidence; runtime **not re-probed** per `_rerun/RULES.md`.

## Medium

### M1. `driftExposure01` is consumed by a kernel whose deposit input is never written

- **Where:** `src/farmbench/engine/spatial/weather-field.ts#cellDelta` returns `driftExposure01`; `src/farmbench/engine/spatial/grid-tick.ts:861,899` pass `driftRetention: 1 - delta.driftExposure01` to `sprayDepositCell`; `grid-tick.ts:856-863` feeds `rateVsLabel` from `layers.sprayDeposit`, which no live application writes.
- **Live chain:** `cellDelta` ← `updateDirtyChunks` ← `applyGridTickToState` ← agronomy tick (`agronomy.ts:2219`). No writer of `layers.sprayDeposit` exists outside the tick itself.
- **Effect:** drift exposure has no observable consequence in a fresh run.
- **Fix:** seed `layers.sprayDeposit` from the applied rate of a spray work order for its covered chunks; then the existing drift-retention multiplication becomes meaningful. Add a test that a windy day lowers deposited damage downwind.

### M2. Spray work orders are not coupled to per-cell weather

- **Where:** `applySprayToZones` is invoked without `windMs`/`driftLossFactor` (`src/farmbench/engine/crop-zone-commit.ts:1424-1433`), so `sprayDriftTransport` (`spatial-nutrients-spray-health.ts:601`) is unused on that path.
- **Effect:** wind does not shift or reduce the zone deposit, despite the helper existing.
- **Fix:** pass live field wind into the zone spray call and record `driftLossFactor`/`downwindDepositLPerAcre` in the application log.

## Low

### L1. `standardCellWeatherFor` is an exported helper with no live caller

- **Where:** `src/farmbench/engine/spatial/weather-field.ts`; recorded as `advisory-no-caller` in `src/farmbench/validity/authority-map.ts:108-118`.
- **Fix:** remove it or mark it clearly as a test-only legacy oracle.

### L2. No per-cell weather observability

- **Where:** `get_grid_status` (`src/farmbench/tools/registry/grid.ts`) publishes moisture, quality and checksums; `GridFieldStats` (`grid-tick.ts`) has no weather fields.
- **Fix:** add bounded per-zone means of precip factor, temperature delta, hail and GDD to `get_grid_status` (paged, like the moisture means).

### L3. Frost stress uses the field soil temperature, not the cell temperature

- **Where:** `grid-tick.ts:769-777` uses `frostStressFactor(soilTempC, 0)` with `soilTempC = field.soil.temperatureC`, while heat stress uses `cellInputs.tMaxC`.
- **Fix:** feed the cell-adjusted temperature (or a cell soil-temperature estimate) into the frost term so frost pockets are per-cell like heat.

## Note on the prompt premise

The claim that `cellWeatherInputs` is intentionally unwired is false in this source: it is imported at `grid-tick.ts:138` and called at `:736`. No finding is recorded for it.
