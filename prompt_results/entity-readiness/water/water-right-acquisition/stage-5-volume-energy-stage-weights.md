# Stage 5 — Volume, energy and stage weights

Scope: `LITRES_PER_ACRE_MM`, `wellCapacityMm`, energy math, tariffs, stage weights — all
must change persisted water and cash, not merely a notice.

## Evidence matrix

| Check | Exact source | Evidence | Pass |
|---|---|---|---|
| Acre-mm constant | `water-rights.ts#LITRES_PER_ACRE_MM = 4_046.8564224` | source-verified | yes |
| Volume conversion | `water-rights.ts#irrigationVolumeLitres` (line 862) | source-verified | yes |
| Well capacity mm/day | `water-rights.ts#wellCapacityMm` (line 366): `capacityLpm × 1440 × condition/100 × availability / (acres × LITRES_PER_ACRE_MM)` | source-verified | yes |
| Drought discount shared | `droughtAvailabilityForSource` used by `wellCapacityMm` (feasibility **and** settlement) | source-verified | yes |
| Pumping energy | `irrigationEnergyKwh`: `(L/1e6) × energyKwhPerMl / clamp(pumpEfficiency, .05, 1)` | source-verified | yes |
| Energy cost | `irrigationEnergyCostCents`: `round(kWh × price)`, safe-integer guard | source-verified | yes |
| Tariffs surface 11 / reclaimed 10 / else 12 | `applyIrrigateCompletion` lines ~1917-1924: `right.energyCostCentsPerKwh ?? (surface 11 : reclaimed 10 : 12)` | source-verified | yes |
| Catalog tariff persisted at purchase | `buy_water_right` writes `energyCostCentsPerKwh` from `source.energy_cost_cents_per_kwh` | source-verified | yes |
| Stage weights | `IRRIGATION_STAGE_WEIGHTS` (line 911): corn flowering 1.5, corn grain_fill 1.25, soybean grain_fill 1.4, sugar_beet vegetative 1.3; `irrigationStageWeight` planted/emergence 0.7, mature/failed 0.5 | source-verified | yes |
| Weight applied to persisted water | `applyIrrigateCompletion`: `deliveryFactor = stageWeight × uniformityFactor × setback.efficacyFactor`; `effectiveMm = appliedMm × deliveryFactor × variableIrrigationFactor` → `soil.waterMm` (+ zones) | source-verified | yes |
| Energy changes cash | `postLedgerEntry` debit `utilities`, credit `cash`; `finance.cashCents -= costCents` | source-verified | yes |
| Runtime arithmetic not just notice | `soil.waterMm = min(fieldCapacityMm, waterMm + effectiveMm)` and `rights[].usedMl += volumeMl` | source-verified | yes |

## Full trace

- **Exposed:** no dedicated tool; these helpers run inside `irrigate_field` /
  `schedule_irrigation` / `schedule_fertigation` (order gate) and
  `applyIrrigateCompletion` (settlement). `get_water_status` exposes
  `projectedEnergyCostCents` for a `plannedMm` query and `wellCapacityMmAtAcres`.
- **Reachable:** all inputs come from persisted right/well/soil/crop state; caller
  `uniformityPct`/`growthStage` are echoed as ignored whenever a persisted value exists
  (`resolveIrrigationAuthority`).
- **Executed:** the gate uses `wellCapacityMm` at order time (`assertIrrigationOrderGates` →
  `checkIrrigationFeasibility`, with `droughtSeverityForState`). At completion,
  `applyIrrigateCompletion` computes `appliedMm = max(0, min(requested, remainingRightMm,
  remainingCapacityMm))`, then `volumeMl`, `energyKwh`, `costCents`, writes
  `irrigationEvents` (bounded to `MAX_IRRIGATION_EVENTS = 400`), increments
  `rights[].usedMl`, and updates `soil.waterMm` (+ per-zone `soilWaterMm` when zoned).
- **Effective:** stage weight and uniformity both reduce effective mm into the field; the
  pumped `appliedMm` (not effective) is what is charged to the right and electricity, so
  an over-application wastes pumped volume (`wastedWaterMm` + `IRRIGATION_OVERAPPLICATION`
  notice) rather than being silently refunded.
- **Observable/recoverable:** `IRRIGATION_CAPACITY_CLAMPED` (requested vs deliverable),
  `IRRIGATION_OVERAPPLICATION`, `PIVOT_UNIFORMITY`, `WATER_CALLER_INPUT_IGNORED`.
- **Settled/durable:** the event row persists `volumeMl`, `energyKwh`, `costCents`,
  optional `wastedWaterMm`; invariants check safe-integer cost and `usedMl ≤ annualLimitMl`.
- **Repeatable/economical:** `pumpedTodayLitres` caps the day's remaining capacity, so a
  second pass in the same day is clamped; the next crop year `normalizeWater` resets
  `usedMl`.

## Observation

The stage weights are published to the agent through `irrigationWindowAdvice`
(`weight`, `inPeakWindow`, `peakStages`, `stageWeights`) and
`get_water_status.fields[].windowAdvice`. No defect found in this stage.

## Outcome

All constants and formulas match the prompt and drive persisted water and cash.
Source-verified; runtime not re-probed.
