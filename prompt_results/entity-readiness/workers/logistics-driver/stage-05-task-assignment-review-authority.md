# Stage 5 - Task assignment and review/delegation authority

Stage verdict: **Fully functional** technically (Low-severity drift).

Haul work binds as a work order, not a chore ticket; a rejected activation does not charge freight
or consume the delivery booking; and a manager can review the delivery through `verify_task`.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Binding | `createOperationWorkOrder` with `effectData { kind: 'haul_grain', lotId, bushels, dest }` (registry/logistics.ts:1125-1140); activation re-checks skill, specialty, CDL, PPE, axle, GVW and payload (registry-work-order-activation.ts:320-640). |
| Rollback | On a rejected activation the handler returns `result.state` before posting freight or consuming the booking (registry/logistics.ts:1206-1258); freight posts only after `OK`/`QUEUED` (1258-1280). |
| Delegation | `delegate_work_order` hands a queued order to a qualified hand (delegation.ts:276-330); `FOREMAN_BLOCKED_OPERATIONS` is spray/harvest, so haul is delegable (delegation.ts:541-552). |
| Review | `verify_task` accepts a haul order id, records `haulReview` on the operator seam, requires the reviewer to be the operator's standing manager or owner, and requires an autonomy policy for a foreman reviewer (delegation.ts:230-300). |
| Farm vs CONTRACTOR | Hired haul uses the worker seam and shift band; contractor hauling has its own locked cost and settlement (coop-system.ts:690-710). |

## Findings

- **LOG-07 (Low)** - a late delivery does not by itself affect performance; only a manager review
  does, and the review is folded by `applyPendingHaulReviews` (worker-performance.ts:338-366).
- **LOG-06 (Low)** - the generic `SPECIALTY_REQUIRED`/`INSUFFICIENT_SKILL` activation rejection omits
  `enablingTool` (registry-work-order-activation.ts:474-490), unlike the spray branch (432-455).
