# Stage 7 - Repair and parts

Verdict: **Fully functional** (source-verified).

## Claim under test

A failed or storm-damaged structure is restorable: `repairStructureToolEntries` exposes a reachable repair with correct schema and cost, `repair_structure` restores condition and clears `stormDamagePct` only at full condition, partial repairs are honest, cash posts once, owner hours or a contractor bind, it is observable, and a second claim in the same tick cannot mint condition.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Repair tool | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` includes `repair_structure` (order 500+); `#repairStructureToolEntries` 646-657 is exactly that entry | source-verified |
| Condition write | `applyStructureConditionWrite` (`machinery.ts` 570-590) recomputes resale from one stable full-condition basis | source-verified |
| Storm-damage clearing | machinery-repair.ts 608-615: `stormDamagePct` is zeroed when the repaired condition reaches 100, otherwise scaled down proportionally - no free full reset | source-verified |
| Cost | `costCents = basis * gainApplied / 100`, `INSUFFICIENT_CASH` guard, one `repairs`/`cash` ledger post | source-verified |
| Full condition | `STRUCTURE_AT_FULL_CONDITION` refusal | source-verified |
| Asset repair | `repair_infrastructure_asset` (`registry/infrastructure.ts` 274+) is the path for a failed `grain_bin`/`silo` | source-verified |
| Double claim | A second repair is priced and posted again; it cannot restore condition beyond 100 or clear damage it did not pay for; each call is a real debit | source-verified |
| Observable | `get_structure_status` (infrastructure.ts 448) and `get_infrastructure_status` (391) | source-verified |

## Notes

- A partial repair lowers but does not clear the storm-damage share, which is the honest representation the prompt asks for.
- Repairing a structure to full condition is also what clears the linked storage failure (`clearLinkedStorageFailure`, machinery-repair.ts 625-630), so a failed bin is recoverable through the same seam when the link exists (see GB-04 for the opening bin).
- No runtime repair call was probed.
