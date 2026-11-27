# Stage 4: delegation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| assign_task validation | assign_task | labor.ts registry | `planChore` checks employment, fatigue, qualification | scheduler capacity | worker/task seams | enabling hints | pay/fatigue charged | planChore, workerAvailable | source-verified |
| delegate_work_order | delegate_work_order | delegation.ts registry | `delegateWorkOrder` status transitions; delegated-hand preference | `runScheduler` owns progress/fuel/wear | order seam | `WORK_ORDER_REASSIGNED` notice | real costs | delegation.ts:590, scheduler/index.ts | source-verified |
| Foreman blocks and spend | delegate_work_order | `FOREMAN_BLOCKED_OPERATIONS`, `foremanCanAssign` | `withinSpendAuthority` -> `APPROVAL_REQUIRED` | scheduler activation checks qualification | n/a | code with reason | n/a | delegation.ts:441,446, workforce.ts:917 | source-verified |
| Proposed-to-queued | delegate_work_order, activate_work_order | schedulerToolEntries | Queued order binds resources or stays visible | `runScheduler` | order status | activation hint | no charge for unrun proposal | registry-work-order-activation.ts | source-verified |

## Complete source trace

`delegateWorkOrder`, `foremanCanAssign` and `FOREMAN_BLOCKED_OPERATIONS` all have live callers (delegation.ts/labor.ts/observe-views.ts). Spend authority is enforced by `withinSpendAuthority` (workforce.ts:917) with callers in the scheduler and delegation helper, so a foreman cannot exceed an acreage-based limit by label. Activation revalidates machine/operator capability; the scheduler, not the delegation helper, owns progress, fuel and wear.

## Stage findings

- No additional stage-specific finding beyond the ranked list.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
