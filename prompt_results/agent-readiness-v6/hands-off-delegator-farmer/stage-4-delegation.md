# Stage 4: delegation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| `assign_task`/`delegate_work_order` validate worker and authority | `assign_task`, `delegate_work_order` | registered in labor/delegation registries | employment/fatigue/qualification checks | scheduler | task/work-order seams | rejection codes | n/a | delegation.ts#delegateWorkOrder, #foremanCanAssign | source-verified |
| Foreman blocks on spray/harvest | tool surface | `FOREMAN_BLOCKED_OPERATIONS` enforced | guarded assignment | n/a | n/a | block reason | n/a | delegation.ts#FOREMAN_BLOCKED_OPERATIONS | source-verified |
| Spend authority is acreage-based | `set_spend_limit` | `withinSpendAuthority` live | limit enforced | n/a | worker seam | n/a | n/a | workforce.ts#withinSpendAuthority | source-verified |
| Scheduler owns execution with real costs | `activate_work_order`, scheduler | `runScheduler`/`postWorkOrderCosts` live | progress/fuel/wear/pay | scheduler | work-order state | reassignment notices | ledger | scheduler/index.ts | source-verified |

## Complete source trace

Delegated work validates worker employment, fatigue/injury, qualification, manager authority, allowlists and spend limits; `foremanCanAssign` blocks spray/harvest for foremen and `withinSpendAuthority` enforces acreage-based limits. Proposed work orders queue with an activation path, and the scheduler (not the delegation helper) executes them with real fuel/wear/pay settlement and reassignment notices.

## Stage findings

- No new finding.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
