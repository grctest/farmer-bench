# Stage 4: delegation (hands-off delegator, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `assign_task`, `delegate_work_order` | `tools/registry/labor.ts`, `tools/registry/delegation.ts` | M/A/E | source-verified |
| Executed | `delegateWorkOrder`, `foremanCanAssign` | `engine/delegation.ts` | worker/order ids, status transitions, `APPROVAL_REQUIRED` | source-verified |
| Effective | `FOREMAN_BLOCKED_OPERATIONS` | `engine/delegation.ts` | spray/harvest foreman blocks | source-verified |
| Effective | `withinSpendAuthority`, `setSpendLimit` | `engine/workforce.ts` | acreage-based authority | source-verified |
| Executed | `runScheduler`, `postWorkOrderCosts`, `operatorQualifiedForOperation` | `engine/scheduler/index.ts` | delegated-hand preference/reassignment, fuel/wear/pay | source-verified |

## Trace

`delegate_work_order` validates worker employment, fatigue/injury, qualification, manager authority, task allowlists and spend limits, moving proposed orders to queued/active with `APPROVAL_REQUIRED` where needed. `FOREMAN_BLOCKED_OPERATIONS` prevents a foreman from autonomously assigning spray or harvest, while `withinSpendAuthority` enforces acreage-based limits. The scheduler — not the delegation helper — owns execution, applying delegated-hand preference, reassignment notices and real fuel/wear/pay settlement. No open finding at this stage.

Finding link: none (see [D-01](../findings-and-fixes.md#d-01--delegated-task-review-outcomes-never-feed-rankability-verification-telemetry) for the review consequence gap).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) D-01 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/facade.ts`. Historical stage analysis above is retained; no runtime probe was run.
