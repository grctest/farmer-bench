# Stage 7 - Repair and parts

Verdict: **Fully functional** (source-verified).

## Claim under test

The store is restorable through the repair path with real time and cost. `repairStructureToolEntries` exposes a reachable repair with a matching schema; `repair_structure` restores condition and clears storm damage only at full condition; parts and labour post once; a damaged cellar reaches repair, it is observable, and a second claim in the same tick fails safely.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Repair entry | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` `repair_structure`; `#repairStructureToolEntries` 646-657 is exactly that entry | source-verified |
| Reaches root store | The handler looks up any `state.structures` record by id - root stores are ordinary structures | source-verified |
| Condition restore | `applyStructureConditionWrite` (`machinery.ts` 570-590) recomputes resale from a stable basis | source-verified |
| Storm damage | machinery-repair.ts 608-615: cleared only at condition 100, scaled otherwise | source-verified |
| Cost | `basis * gainApplied / 100`, `INSUFFICIENT_CASH`, one `repairs`/`cash` post | source-verified |
| Full condition | `STRUCTURE_AT_FULL_CONDITION` | source-verified |
| Second claim | A second call re-prices and re-posts for new gain; it cannot exceed 100 or clear damage it did not pay for. There is no `REPAIR_ALREADY_PENDING` for structures, but no condition is minted without a matching debit. | source-verified |
| Observable | `get_structure_status` (`infrastructure.ts` 448) | source-verified |

## Notes

- `repair_infrastructure_asset` is the parallel path for the failed asset record; a root store and its asset are repaired through two tools, and full structure repair clears a linked storage failure when the link exists (`clearLinkedStorageFailure`).
- No runtime repair was probed.
