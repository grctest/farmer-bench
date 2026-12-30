# Stage 5 — Volume, energy and stage weights

## Scope

Verify `irrigationVolumeLitres` (`LITRES_PER_ACRE_MM = 4,046.8564224`), `wellCapacityMm` (1,440 min/day × condition × `(1 − 0.25·drought)`), `irrigationEnergyKwh`, `irrigationEnergyCostCents` (surface 11¢/kWh, reclaimed 10¢/kWh, else 12¢/kWh) and `irrigationStageWeight` change the persisted field water and the energy cash cost rather than only a notice.

## Trace matrix

| Gate item | Evidence | Class |
|---|---|---|
| Volume | `src/farmbench/engine/water-rights.ts#irrigationVolumeLitres(mm, acres)` = `mm × acres × LITRES_PER_ACRE_MM`; constant `LITRES_PER_ACRE_MM = 4_046.8564224`, `LITRES_PER_ML = 1_000_000` | source-verified |
| Well capacity | `#wellCapacityMm(well, acres, droughtSeverity, sourceType)` = `(capacityLpm × 1440 × clamp(condition,0,100)/100 × availability) / (acres × 4_046.8564224)`; throws on non-finite/≤0 capacity; `availability` is the drought curve for the right's `sourceType` | source-verified |
| Drought cut wiring | the same transient severity (`droughtSeverityForState`) is passed by the order gate and re-read inside `applyIrrigateCompletion`, so feasibility and settlement agree | source-verified |
| Energy kWh | `#irrigationEnergyKwh` = `(litres/1e6) × (energyKwhPerMl / clamp(pumpEfficiency, 0.05, 1))`; a well created by `buy_water_right` carries `1.8` and `0.65` | source-verified |
| Energy cents | `#irrigationEnergyCostCents` = `round(kWh × price)` with integer-safe check; price defaults to 12¢/kWh | source-verified |
| Tariff authority | settlement (`applyIrrigateCompletion`) reads `right.energyCostCentsPerKwh` first (written by `buy_water_right` from the catalog row = 12), then legacy fallback: `surface → 11`, `reclaimed → 10`, else `DEFAULT_ELECTRICITY_CENTS_PER_KWH = 12` | source-verified |
| Stage weights | `IRRIGATION_STAGE_WEIGHTS`: `corn:flowering 1.5`, `corn:grain_fill 1.25`, `soybean:grain_fill 1.4`, `soybean:flowering 1.2`, `potato:grain_fill 1.4`, `sugar_beet:vegetative 1.3`, `canola:flowering 1.4`, …; `irrigationStageWeight` falls back to `0.7` for `planted`/`emergence`, `0.5` for `mature`/`failed`, else `1` | source-verified |
| Stage weight caller | `applyIrrigateCompletion` resolves stage from **persisted** `field.cropStand.stage` first (`resolveIrrigationAuthority` — persisted wins over caller `growthStage`), computes `deliveryFactor = stageWeight × uniformityFactor × setback.efficacyFactor`, and applies `effectiveMm = appliedMm × deliveryFactor` to `field.soil.waterMm` (capped at `fieldCapacityMm`) | source-verified |
| Persisted water | `fields[i].soil.waterMm = min(fieldCapacityMm, waterMm + effectiveMm)`; `water.rights[].usedMl += volumeMl`; an `IrrigationEventState` is appended with `volumeMl`, `energyKwh`, `costCents`, optional `wastedWaterMm` | source-verified |
| Cash posting | `postLedgerEntry(utilities debit / cash credit, costCents)` and `finance.cashCents -= costCents`; `costCents <= 0` returns before the ledger | source-verified |
| Clamp disclosure | when `effectData.mm > remainingCapacityMm` a `IRRIGATION_CAPACITY_CLAMPED` notice is appended with requested vs deliverable mm | source-verified |
| Observation | `get_water_status` per field publishes `windowAdvice {weight, inPeakWindow, peakStages, stageWeights}`, `wellCapacityMmAtAcres`, `pumpedTodayMm`, `projectedEnergyCostCents`; `fieldDecisionProjection.waterService` publishes `flowPerHour`, `dailyCapacityMm`, `tariffCentsPerUnit` | source-verified |

Worked numbers (source-derived, 40 ac, no drought, well 138 LPM, condition 100): `wellCapacityMm = 138×1440/(40×4046.8564224) = 1.228 mm/day` (0.921 mm/day at drought severity 1). 1 mm over 40 ac = 161,874 L = 0.1619 ML; energy = 0.1619 × 1.8 / 0.65 = 0.4483 kWh; cost = `round(0.4483×12) = 5¢`. Full 25 ML/year at 65% efficiency = 833 kWh-equivalent → `round(25 × (1.8/0.65) × 12) = 831¢`, but per-pass rounding applies. Stage weighting multiplies the **soil depth**, so a 1 mm pass at corn flowering adds `1.5 mm` to `soil.waterMm` while charging 1 mm of permit and energy.

## Gate verdicts

- **Exposed** — pass. All helpers are exported and reachable through `irrigate_field` / `get_water_status`.
- **Reachable** — pass. Preconditions are a purchased or implicit right plus machine/operator activation.
- **Executed** — pass. Settlement runs inside `applyIrrigateCompletion` via `crop-completion.ts` on order completion.
- **Effective** — pass. The water, permit usage, electricity and ledger all change from the same computed `appliedMm`.
- **Observable** — pass. Capacity is published in mm, pumped-today and the seven-day window advice are exposed.
- **Settled** — pass. One event row, one balanced ledger entry, one cash decrement; `assertWater` validates the event on the next tick.

## Findings

- **DW-08 (Low)** — the stage weight multiplies delivered soil depth. At a peak stage the field gains up to **1.5 mm of soil water per 1 mm pumped** and paid for (a flowering pass can lift a field to capacity while charging 1 mm of permit/energy, and the `wastedWaterMm` notice will not fire because only retention is measured). This is a modelling amplification, not a crash: the right, energy and ledger remain internally consistent for the pumped volume. Fix by moving the weight onto the yield-water-value channel rather than the soil-water depth multiplier.
- **DW-06 (Low)** — for a hypothetical reclaimed right the engine capacity curve would use the well 25% cut (Stage 4).
