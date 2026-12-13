# Gate 5 - Persistent

Stand failure, seedbank, pathogen pressure and lot condition must survive
documented boundaries.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Night pass; harvest; storage; rollover |
| Registration/availability predicate | Field/lot persists |
| Handler | `advanceWeedSeedbank`, `decayHerbicideCarryover`, `advanceStoredCropQuality`, `withFieldHistory` |
| Engine mutation | Soil/seedbank/carryover persist; lot grade/moisture persist; stand persists until harvested/terminated |
| Scheduler/Night caller | Agronomy; storage Night |
| Persisted state | Field soil/seedbank/history, stand, lot, ledger |
| Observation/alert | Field status; carryover markers (pumpkin/dry bean only) |
| Recovery action | Rotation, cover, tillage, drying |
| Buyer/disposal gate | Lot grade |
| Ledger/NAV settlement | `computeNav` |
| Exact source symbol | `src/farmbench/engine/field-history.ts#withFieldHistory`; `#UNHARVESTED_HISTORY_MARKERS` (:710-714) |
| Evidence class | source-verified |

## Assessment

**Partial.** Soil, seedbank, lot grade and debts persist. An unharvested hybrid year is invisible across the boundary: the marker table has no `corn_early`, and `withPlantingHistoryQuality` (:685) has no production caller (E-01).
