# Stage 7 - Repair and parts (loader vs structure)

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Loader repair quote from NAV basis, express x1.5 | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `#dealerRepairQuoteCents`, `#REPAIR_EXPRESS_MULTIPLIER` | source-verified |
| Downtime 2/4 days + parts delay, -1 express, -1 yard, floor 1 | `#repairDowntimeDays`, `#repairPartsDelayDays`, `#isPeakRepairSeason` | source-verified |
| Yard: half quote + stocked part + crew/skill gate | `#machineRepairQuote`; `src/farmbench/tools/registry/machinery-repair.ts` (`repair_machine`) | source-verified |
| NAV debits once | `#repairValueGainCents`, `#repairNetNavCents`; `#repairCompletionKey`, `#applyIdempotentRepair` | source-verified |
| `repair_structure` is distinct and requires a completed loader construct order | `src/farmbench/tools/registry/machinery-repair.ts` (`repair_structure` invoke: `constructOrder`, `constructMachine`, `constructReady`) | source-verified |
| Structure repair restores condition/resale and clears failed bin/silo | `src/farmbench/engine/infrastructure-assets.ts#applyStructureConditionWrite`, `#clearLinkedStorageFailure` | source-verified |
| Storm damage per event capped at 40% | `src/farmbench/engine/infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT` (40) | source-verified |
| Failed bin/silo adds 0.25 spoilage | `#FAILED_BIN_SPOILAGE_STEP` (0.25), `#failedStorageSpoilageFactor` | source-verified |

## Notes

- `repair_machine` prices the loader; `repair_structure` prices a building and refuses with `PRECONDITION_FAILED` (enabling `start_work_order`, follow-up `activate_work_order`) unless a completed construct order is bound to a delivered, non-grounded, non-laid-up loader that carries `construct`.
- Structure repair charges from the stable full-condition basis (`assetFullConditionValueCents`), so a written-down resale cannot be repaired into a NAV mint; the gain per call is capped at 25 points.
- No runtime repair was probed.
