# Stage 7 - Repair and parts

Verdict: **Fully functional** (source-verified).

## Claim under test

`repairStructureToolEntries` exposes the protected-cultivation structures with matching schemas; repair restores condition and clears storm damage only at full condition; parts and labour post once; a faulted greenhouse reaches repair, the repair is observable, and a second claim in the same tick cannot mint condition or erase a fault twice.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Structure repair | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` `repair_structure`; `#repairStructureToolEntries` 646-657 is exactly that entry | source-verified |
| Targets protected structures | The protected structure is a `state.structures` entry (`protected-cultivation.ts` 270-282), so `repair_structure` reaches it by id | source-verified |
| Storm damage | Cleared only at condition 100, scaled otherwise (machinery-repair.ts 608-615) | source-verified |
| Cost once | `basis * gainApplied / 100`, `INSUFFICIENT_CASH`, one `repairs`/`cash` post | source-verified |
| Full condition | `STRUCTURE_AT_FULL_CONDITION` | source-verified |
| Controller fault | Separately serviced by `manage_greenhouse action=service` (GREENHOUSE_SERVICE_COST_CENTS 2,500, once per day) | source-verified |
| Observable | `get_structure_status` (`infrastructure.ts` 448); service result | source-verified |

## Notes

- Structure condition and controller fault are two independent repair seams (physical shell vs climate controller), each idempotent in its own way.
- A second structure repair re-prices the remaining gain; it cannot exceed 100.
