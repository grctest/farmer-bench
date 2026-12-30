# Stage 5 — Task assignment and review/delegation authority

**Verdict: Partially functional (source-verified).** Work-order bindings are gated by `operatorQualifiedForOperation`; `delegateWorkOrder`/`verifyTask` route operator work under owner or foreman review; rejected bindings are non-destructive. The `FOREMAN_BLOCKED_OPERATIONS` seam blocks foreman ownership of spray/harvest work orders and foreman assignment of non-allowlisted tasks, so those remain owner-managed.

## Evidence matrix

| Criterion | Evidence (source-verified) | Result |
|---|---|---|
| **Exposed** | `delegate_work_order`, `verify_task`, `assign_task`, `get_task_queue`, `get_delegation_status` are single registry entries | Pass |
| **Reachable** | `delegate_work_order` runs manager/ownership/qualification checks; `verify_task` checks manager hierarchy and autonomy | Pass |
| **Executed** | Qualified bind writes `workOrders[].operatorId`; failures return the original state | Pass |
| **Effective** | Lifecycle tickets carry `managerId` and are scored by `verifyTask`; unreviewed hauls do not earn verified credit | Pass |
| **Observable** | Delegation status and task queue expose manager, progress, status, blockers, review obligations | Pass |
| **Durable** | Bindings and reviews persist on `WorkOrder` / `TaskAssignmentState`; failed critical review is recoverable (reopened, not deleted) | Pass |

## Complete trace

- **Delegation:** `delegateWorkOrder` (`src/farmbench/engine/delegation.ts`) checks: manager can supervise, order queued/proposed, worker employed, fatigue/injury → `OPERATOR_EXHAUSTED`, foreman blocked operation → `FOREMAN_NOT_AUTHORISED` (`managerId !== ORG_OWNER_ID && !foremanCanAssignOrder(order.operation)`, line 887), spend authority, then `operatorQualifiedForOperation` → otherwise `OPERATOR_NOT_QUALIFIED`. The public `delegate_work_order` handler passes the real qualification predicate and persists the binding.
- **Review:** `verifyTask` (`delegation.ts:273`): owner always; foreman requires the reviewer to be the task's manager, `canSupervise`, `supervisorAvailable`, a seam with `reviewThreshold`/`autoVerify`, and `taskReviewScore >= reviewFloor`; a failed critical task can only be re-opened by the owner or by a foreman with `autoVerify` and score ≥ `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`. A failed review reopens the task rather than deleting it, and the delegated haul-review path records the outcome on the operator seam for Night scoring.
- **`FOREMAN_BLOCKED_OPERATIONS`:** `['spray','harvest']` (`delegation.ts:700`), consumed by `foremanCanAssignOrder` in `operatorQualifiedForOperation` (a foreman cannot be bound to those operations) and in `delegateWorkOrder`. `assign_task` adds a foreman re-delegation allowlist (`foremanCanAssign`) that excludes `spray` and `harvest_support` → `FOREMAN_NOT_AUTHORISED`. `TASK_KIND_SPECS.spray` is `critical: true`, `requiredCertifications: ['sprayer_applicator','wps_handler']`, so a spray task is created/reviewed by the owner and evaluated through the cert gate.
- **`TASK_KIND_SPECS`:** defines `minSkill`, `critical`, `requiredCertifications`, `nightPremiumMultiplier`; `planChore` enforces specialty/cert requirements (`OPERATOR_NOT_QUALIFIED`), no-show, exhaustion, overtime, pay and fatigue.
- **Rollback:** a rejected binding returns the unmodified input state and no scheduler hours are consumed; hours are charged only as progress is actually made.
- **Observation:** `get_delegation_status`, `get_task_queue` and the observation worker view expose manager, review threshold, `autoVerify`, `taskReviewScore`, unfinished/blocked tasks.
- **Settlement:** reviews are not cash events but control the verified credit used for worker performance; a failed critical review can withhold pay (`failedCriticalPayCents`).

## Findings

- No new defects. The "foreman may not review spray/harvest" intent is realised through manager linkage + foreman allowlists, not a separate review block; note this indirection in the docs if a direct `verifyTask` block is expected.
