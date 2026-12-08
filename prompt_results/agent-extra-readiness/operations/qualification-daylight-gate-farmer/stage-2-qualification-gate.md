# Stage 2 - Qualification gate

Does `operatorQualifiedForOperation` gate binding by skill and authority for the operation?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | Internal predicate; reached from work-order and scheduler tools. |
| Registration/availability | Exported from `src/farmbench/engine/scheduler/index.ts:278`. |
| Handler | Checks owner fatigue (>=90) and haul CDL; for hired hands: employed, foreman blocklist, `workerAvailable`, daily shift cap, spray-duty commitment, field-work skill floor, mapped specialty, specialty skill floor, spend authority, spray certs, haul skill/CDL (`src/farmbench/engine/scheduler/index.ts:278-380`). |
| Engine mutation | None; it is a gate. Callers then reserve/activate or resume. |
| Scheduler/Night caller | Queued dispatch (`1186-1260`), weather resume (`1617-1635`), repaired-machine resume (`1715-1739`), Night plan (`2050-2056`), manual resume (`src/farmbench/tools/registry/scheduler.ts:1350-1368`), manual activation (`392-414`). |
| Persisted state/invariants | Reads worker specialty/certifications/spend limit and `workerSeams`. |
| Observation/alert | Rejection codes (`OPERATOR_EXHAUSTED`, `NOT_CERTIFIED`, capacity shortfall). |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`. |
| Evidence class | source-verified. |

## Trace

The predicate is not advisory. Every path that binds an operator to a work order calls it, and an unqualified hand leaves the order queued (dispatch) or refused (manual). Foremen cannot be bound to spray/harvest because the same `foremanCanAssignOrder` blocklist is shared with the delegation handler (`src/farmbench/engine/delegation.ts:532-534`).

The one documented-but-missing piece is the retired/deceased owner check (finding F14-2, now Low): the code checks fatigue and CDL for the owner at `285-301`, but no owner retirement/death state exists anywhere in the source, so `lat.md/scheduler.md:61` is stale documentation rather than a missing live gate.

This stage is functional for skill/authority.
