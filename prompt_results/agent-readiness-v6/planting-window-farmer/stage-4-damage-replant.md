# Stage 4 - Damage and replant

Crusting emergence loss, frost kill, population triggers, season feasibility and the replant path. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Crusting loss | Emergence loss is computed from persisted stand crust rain and soil texture | `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`; `src/farmbench/engine/crop-zones.ts:1884`; `observability.ts:2779-2782` | source-verified | Pass |
| Population trigger | Replant trigger compares emerged plants to the crop target, using the Jan-converted planting date | `timing-curves.ts#replantTriggered`; `crop-zones.ts:1906`; `observability.ts:2768-2778` | source-verified | Pass |
| Persisted damage | Stand damage (emerged plants, crust rain, hail, death cause) is persisted by agronomy/Night, not caller labels | `src/farmbench/engine/agronomy.ts#createAgronomySystem`; `crop-zones.ts` stand writes | source-verified | Pass |
| Advice source | `get_replant_advice` reports target source (`planted` vs `trigger_table`), persisted `replantRecommended` when present, hail recommendation and feasibility | `observability.ts:2791-2819` | source-verified | Pass |
| Caller day/rain | Caller `plantingDay` and `rainMmLast48h` are ignored and echoed (prior V28-02 fixed) | `observability.ts:2762-2766` | source-verified | Pass |
| Caller crop | The optional `crop`/`cropId` argument still overrides the stand's crop id for the trigger table lookup when supplied | `observability.ts:2758-2761` | source-verified | F28-A (Low) |
| Replant path | `plant_field` accepts `replant:true` (or the zone terminate/replant path) and replants only where the stand check allows | `registry-work-order-planting.ts:1774-1778`; `src/farmbench/tools/registry-work-orders.ts#createTerminateWorkOrder` | source-verified | Pass |
| Non-destructive failure | A refused replant leaves the old stand, seed and cash unchanged | `createPlantingWorkOrder` rejection paths | source-verified | Pass |
| Feasibility | Remaining season is checked against target GDD, so a late replant is refused or warned rather than silently planting into certain failure | `observability.ts#replantFeasibleForDay`; `src/farmbench/engine/phenology.ts#gddForDay` | source-verified | Pass |

## Notes

- F28-A: a caller can ask for advice about a different crop than the stand. The planting day and rain are now persisted, but the crop label is not cross-checked. Exact fix and regressions are in [findings-and-fixes.md](findings-and-fixes.md).
- Crusting and hail advice are read-only; the settlement authority remains the stand written by agronomy (source-verified).
