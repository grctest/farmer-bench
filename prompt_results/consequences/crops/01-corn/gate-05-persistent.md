# Gate 5 - Persistent

Stand failure, compaction, `weedSeedbank`, pathogen pressure, lot quality/moisture
and debts must survive their documented boundaries.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Night pass; harvest; storage; year rollover |
| Registration/availability predicate | Field/lot persists |
| Handler | `advanceWeedSeedbank`, `decayHerbicideCarryover`, `advanceStoredCropQuality`, `withFieldHistory` |
| Engine mutation | Soil/seedbank/carryover persist on the field; lot grade/moisture persist in inventory; field history rows at harvest; stand remains until harvested or terminated |
| Scheduler/Night caller | `createAgronomySystem`; storage Night pass |
| Persisted state | Field soil/seedbank/history, stand, lot, ledger |
| Observation/alert | Field status; carryover marker alerts (pumpkin/dry bean only) |
| Recovery action | Rotation, cover, tillage, drying |
| Buyer/disposal gate | Grade persisted on the lot |
| Ledger/NAV settlement | `computeNav` crop and inventory buckets |
| Exact source symbol | `src/farmbench/engine/field-history.ts#withFieldHistory`; `src/farmbench/engine/soil.ts#decayHerbicideCarryover` |
| Evidence class | source-verified |

## Assessment

**Partial.** Soil, seedbank, herbicide carryover, lot grade and debts persist. The unharvested-corn marker does not exist (only `pumpkin`/`dry_bean` are in `UNHARVESTED_HISTORY_MARKERS`, `field-history.ts` :710-714), and `withPlantingHistoryQuality` (:685) has no production caller, so an unharvested corn year is invisible across the boundary (C-01).
