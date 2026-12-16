# Stage 2 - Window planning

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - planning helpers are consumed by field-work/work-order handlers |
| Reachable | Pass - `plantingWindowsForCrop` is a pure helper over catalog/state |
| Executed | Pass (source) - booking reads it |
| Effective | Pass (source) - optimum window, soil gate and late tiers annotate the booking |
| Observable/recoverable | Pass - `outside_catalog_window` warning is non-blocking |
| Settled/durable | Pass (source) - late planting stamps a fitness factor |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Window view prefers calibrated windows then legacy slopes | `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop` | SV |
| Run days are converted from Jan-day ordinals for late tiers | `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS`; `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines` | SV |
| Final planting coverage has a void factor 0.7 | `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`; applied in `src/farmbench/engine/crop-completion.ts:841` | SV |
| Caller final-planting override is rejected | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (prompt note V28-01) | SV |
| Calibrated soil-temperature gate | `src/farmbench/engine/timing-curves.ts#calibratedPlantingSoilTempGate` | SV |
| Potato uses a 7.2 C gate matching its GDD base | `lat.md/crops.md#Planting timing and weather losses` | SV |
| Frost stand failure is seeded per year/day/field | `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails`, `#PLANTING_FROST_STREAM` | SV |

## Trace

- Tools: `plant_field` (`*`), `create_work_order` variants, `get_crop_guide`.
- Availability: field without stand; seed; window.
- Handler mutation: stand fitness product (date, herbicide, frost, carryover).
- Scheduler/Night: completion.
- Persisted state: planting day, fitness, variety.
- Observation: window warnings, late tiers.
- Ledger/NAV: none at booking beyond seed.
- Rejection/recovery: planted late is allowed with a priced factor; override argument refused.

## Notes

`finalPlantingCoverage` retains an internal override parameter, while public tools derive coverage from published state.
