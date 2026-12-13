# Stage 7 - Repair and parts

Verdict: **Fully functional** (source-verified).

## Claim under test

Restore a failed utility through real repair. `repairStructureToolEntries` exposes the tank and water system with matching provider-visible schemas; repair restores condition and clears damage for a real price and delay; parts and labour post once; the availability predicate is reachable; a second claim in the same tick cannot mint condition or erase damage twice.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tool | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` `repair_structure`; `#repairStructureToolEntries` 646-657 is exactly that entry | source-verified |
| Targets | Any `state.structures` id - both `fuel_tank` and `water_system` qualify | source-verified |
| Restore | `applyStructureConditionWrite` (`machinery.ts` 570-590) recomputes resale from a stable basis | source-verified |
| Storm damage | Cleared only at full condition, scaled otherwise (machinery-repair.ts 608-615) | source-verified |
| Cost once | `basis * gainApplied / 100`, `INSUFFICIENT_CASH`, one `repairs`/`cash` post | source-verified |
| Full condition | `STRUCTURE_AT_FULL_CONDITION` | source-verified |
| Second claim | Re-prices remaining gain; cannot exceed 100 or clear damage not paid for | source-verified |
| Pump repair | `repair_infrastructure_asset` (`registry/infrastructure.ts` 274+) | source-verified |
| Observable | `get_structure_status` (`infrastructure.ts` 448) | source-verified |

## Notes

- There is no tick-scoped pending guard, but each debit matches the applied gain, so a repeat cannot mint condition.
- A tank at condition 0 can be repaired, but until it is, fuel supply ignores the condition (FS-01).
