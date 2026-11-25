# Stage 3: Grazing — intercrop-grazing-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`graze_cover_crop` (`M/A/E`) with `fieldId`/`field_id`, `herdId`/`herd_id`, integer `days` 1–30; existing ruminant herd, 21-day rest, residual/forage floor, `checkRotation`, `grazePaddock`, feed-reserve credit, manure return, labor cost and record cap; no scheduler capacity accounting assumed.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `graze_cover_crop` in `intercroppingToolEntries` (`M/A/E`, order 152, `available: state.livestock.length > 0`, `prerequisite: 'livestock'`) | source-verified |
| Provider schema / fallback / aliases | Closed keys `fieldId`/`field_id`, `herdId`/`herd_id`, `days`; `UNSUPPORTED_SPECIES` result adds `enablingTool: 'buy_livestock'` | source-verified |
| Dispatcher validation | Domain prerequisite plus direct validation of days/rest/forage | source-verified |
| Handler | Calls `grazeCoverCrop(state, fieldId, herdId, days, clock, seed)` | source-verified |
| Engine mutation | Checks 21-day rest, `checkRotation`, forage floor, record cap and cash; applies `grazePaddock`, writes soil N from manure, updates `feedReserveKg`/`feedReserveValueCents`/`manureKg`, posts labor cost | source-verified |
| Scheduler / Night caller | Direct mutation; no work order or scheduler capacity charge | source-verified |
| Persisted state / invariants | Cover grazing record, paddock and herd reserves persist; invariants check cash/ledger | source-verified |
| Observation / alert | `get_intercrop_status` exposes rest days, parasite load and forage | source-verified |
| Ledger / NAV / scoring | Grazing labor posts once; feed value uses `NOMINAL_FEED_VALUE_CENTS_PER_KG` and herd reserves are read by `advanceHerdForTick` | source-verified |

## Positive path

A rested ruminant herd grazes standing forage within the residual floor, gaining feed reserve and returning manure N at a posted labor cost.

## Negative / guard path

`PRECONDITION_FAILED` for rest/forage/herd, `UNSUPPORTED_SPECIES` with enabling tool, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR` for out-of-range days; no partial mutation on rejection. **M-60-2:** rest regrowth is computed with `rainMm: 0, nitrogenKgHa: 0`.

## Exact source citations

- src/farmbench/tools/registry/intercropping.ts#graze_cover_crop
- src/farmbench/engine/intercropping.ts#grazeCoverCrop#coverPaddockFor#RUMINANT_SPECIES#FORAGE_KG_PER_HEAD_DAY
- src/farmbench/engine/grazing.ts#checkRotation#grazePaddock#restPaddockGrowth#PADDOCK_REST_DAYS_REQUIRED#RESIDUAL_MIN_CM
- src/farmbench/engine/livestock-reserves.ts#NOMINAL_FEED_VALUE_CENTS_PER_KG

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-60-2 (Medium)** — rest regrowth ignores weather and nitrogen.
