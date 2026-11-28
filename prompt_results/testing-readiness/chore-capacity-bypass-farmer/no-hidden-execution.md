# No hidden execution — chore-capacity-bypass farmer

## Verdict

**Guarded.** Delegation cannot complete work that capacity would refuse; it only assigns an operator and queues the order.

## Design intent (lat.md)

`lat.md/tool-domains.md#Work-order tools` and `lat.md/scheduler.md#Capacity` require delegated work to pass through the scheduler; prompt §3.4 forbids hidden execution via `delegateWorkOrder`.

## Current-source verification

- **source-verified** `delegation.ts:590-640` — `delegateWorkOrder` validates the manager, checks spend authority (`:626-628`), then sets `operatorId`/`queued` (`:635-640`); it does not advance progress or post settlement.
- **source-verified** `scheduler/index.ts` owns order activation and progress, applying `crewSlotsAfterReserves` before binding an operation.
- **source-verified** no chore or delegation path invokes the work-order activation helper directly.

## Observed state changes / rejection codes / score effects

- **source-verified:** delegating an order changes only its operator/queued fields; the order completes later (if at all) through the scheduler's capacity-gated activation.
- **Rejection codes:** `APPROVAL_REQUIRED` (over spend limit), manager/authority errors; no silent completion.
- **Score effect:** none at delegation; settlement occurs only on real scheduler progress.

## Gap

No functional gap in delegation itself. The capacity caveat is `duty-hours.md` (chore hours not charged) and the spend caveat in `spend-authority.md`.

## Fix direction (prose only)

None required.

**Evidence: source-verified.**
