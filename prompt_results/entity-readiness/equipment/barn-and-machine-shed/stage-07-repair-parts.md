# Stage 7 - Repair and parts

Verdict: **Fully functional** (source-verified).

## Claim under test

`repair_structure` restores condition and clears `stormDamagePct` only at full condition. `repairStructureToolEntries` exposes barn and shed with matching provider-visible schemas; partial repairs reduce damage proportionally rather than granting a free full reset; parts and labour post once. A storm-broken barn reaches repair, the repair is observable, and a second claim in the same tick cannot mint condition or clear damage twice.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tool | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` `repair_structure`; `#repairStructureToolEntries` 646-657 is exactly that entry | source-verified |
| Both structures | Handler looks up any `state.structures` id, including `barn` and `machine_shed` | source-verified |
| Storm damage clearing | machinery-repair.ts 608-615: zero at condition 100, scaled proportionally otherwise | source-verified |
| Condition write | `applyStructureConditionWrite` (`machinery.ts` 570-590) recomputes resale from one stable basis | source-verified |
| Cost once | `basis * gainApplied / 100`, `INSUFFICIENT_CASH` guard, one `repairs`/`cash` post | source-verified |
| Full condition | `STRUCTURE_AT_FULL_CONDITION` refusal | source-verified |
| Observable | `get_structure_status` (`registry/infrastructure.ts` 448) | source-verified |
| Second claim | A second call re-prices the remaining gain and posts again; it cannot exceed 100 or clear damage not paid for | source-verified |

## Notes

- There is no tick-scoped pending guard for structures (unlike `repair_machine`'s `REPAIR_ALREADY_PENDING`), but the operation is idempotent at full condition and each debit matches the gain, so a repeat cannot mint condition.
