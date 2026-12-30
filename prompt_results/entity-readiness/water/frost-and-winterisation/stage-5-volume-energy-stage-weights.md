# Stage 5 — Volume, energy and stage weights

## Scope

`irrigationVolumeLitres`, `wellCapacityMm`, `irrigationEnergyKwh`,
`irrigationEnergyCostCents`, `irrigationStageWeight` — must change persisted
field water and the energy cash cost, not just a notice.

## Trace

| Symbol | Location | Formula | Consumer |
|---|---|---|---|
| `LITRES_PER_ACRE_MM` | `water-rights.ts:88` | 4,046.8564224 | volume, capacity |
| `irrigationVolumeLitres` | `water-rights.ts:862` | `mm × acres × LITRES_PER_ACRE_MM` (rejects negative) | energy, `applyIrrigateCompletion` `volumeMl` |
| `wellCapacityMm` | `water-rights.ts:366` | `capacityLpm × 1440 × condition/100 × droughtAvailability / (acres × LITRES_PER_ACRE_MM)` | `checkIrrigationFeasibility`, `applyIrrigateCompletion` clamp, `get_water_status` |
| `irrigationEnergyKwh` | `water-rights.ts:873` | `(litres / 1e6) × (energyKwhPerMl / pumpEfficiency)` (efficiency clamped 0.05..1) | cost |
| `irrigationEnergyCostCents` | `water-rights.ts:892` | `round(kWh × price)`, safe-integer check | settlement |
| `IRRIGATION_STAGE_WEIGHTS` | `water-rights.ts:911` | corn flowering 1.5, grain fill 1.25; soybean grain fill 1.4; etc. | `irrigationStageWeight` |
| `irrigationStageWeight` | `water-rights.ts:931` | table lookup, else planted/emergence 0.7, mature/failed 0.5, else 1 | `applyIrrigateCompletion` `deliveryFactor` |
| `irrigationWindowAdvice` | `water-rights.ts:957` | weight + peak stages | observation / status |

### Settlement (`applyIrrigateCompletion`, `water-rights.ts:1726`)

- `appliedMm = min(effectData.mm, remainingRightMm, remainingCapacityMm)`.
- `deliveryFactor = stageWeight × uniformityFactor × setback.efficacyFactor`.
- `effectiveMm = appliedMm × deliveryFactor` (or zone-weighted with VRI);
  `field.soil.waterMm` is increased by `min(fieldCapacity, soil+effectiveMm)`.
- `volumeMl = irrigationVolumeLitres(appliedMm, order.acres) / 1e6`; the right's
  `usedMl` increases by `volumeMl`; an `IrrigationEventState` records
  `volumeMl`, `energyKwh`, `costCents` (bounded to last 400).
- Tariff: `right.energyCostCentsPerKwh` when present (stamped by
  `buy_water_right` from the source; surface 11¢, reclaimed 10¢), else 12¢.
- A capacity clamp or over-allocation is disclosed (notice
  `IRRIGATION_CAPACITY_CLAMPED` / `IRRIGATION_OVERAPPLICATION`); an over-request
  also records an `irrigation_allocation` violation.
- Ledger: `utilities` debit / `cash` credit for `costCents`; `finance.cashCents`
  is set from `accountBalanceCents(ledger, 'cash')`.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Exposed | `irrigate_field` (phase `M/A/E`) + `get_water_status` | pass |
| Reachable | exercises the real gate (see stage 3) | pass |
| Executed | `createIrrigateWorkOrder` → completion dispatch (`crop-completion.ts:1775`) | pass |
| Effective | `soil.waterMm`, right `usedMl`, energy `cash` all change | pass |
| Observable | `get_water_status.fields[].projectedEnergyCostCents`, `wellCapacityMmAtAcres`, `pumpedTodayMm` | pass |
| Settled | single integer-cent ledger post; `assertWater` invariants | pass |
| Units | integer cents (`Math.round`), volume in ML on the right, kWh recorded on the event | pass |

## Status

Evidence class: `source-verified`. Outcome: functional.

