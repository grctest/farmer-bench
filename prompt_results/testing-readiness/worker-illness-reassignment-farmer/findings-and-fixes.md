# Findings and fixes - worker illness and reassignment

## 1. LOW - `CrewReadinessObservation` omits the `illness` field the projection publishes

- Evidence: `src/farmbench/engine/observe-views.ts:4729` spreads `{ illness: worker.illness }`, but `src/farmbench/engine/observe.ts#CrewReadinessObservation` (1767-1861) declares `injury` and no `illness`. Spread properties bypass excess-property checking, so this compiles while the published type understates the payload.
- Impact: an agent or UI reading the typed observation cannot discover the illness record or its `daysRemaining`, even though it is present on the wire.
- Fix: add `readonly illness?: WorkerIllnessState;` beside `injury` in `CrewReadinessObservation` (observe.ts) and surface `daysRemaining` in the readiness row.
- Positive regression scenario: a worker with `illness.daysRemaining = 2` appears in the observation with that record and is excluded from assignment.
- Negative regression scenario: a healthy worker has no `illness` key, and the observation is byte-identical to the current output.

## 2. LOW - Reassignment refusal reuses `OPERATOR_EXHAUSTED` for illness and injury

- Evidence: `src/farmbench/engine/delegation.ts#delegateWorkOrder` (852-858) returns `OPERATOR_EXHAUSTED` for fatigue >= 90, injury and illness alike.
- Impact: the agent is told the hand is exhausted when the true cause is illness with a known recovery window; the enabling remedy is different (wait vs reassign vs rest).
- Fix: return a distinct code (`WORKER_UNAVAILABLE`) with `data: { reason: 'illness' | 'injury' | 'fatigue', daysRemaining? }`, keeping `OPERATOR_EXHAUSTED` for the fatigue case or as a legacy alias.
- Positive regression scenario: delegating to an ill worker is refused with the illness reason and the work order is unchanged.
- Negative regression scenario: delegating to a healthy hand succeeds and binds the order.

## 3. INFO - Duration constants and the invariant bound are expressed differently

- Evidence: `labor-system.ts` draws 2..4 days (`WORKER_ILLNESS_MIN_DAYS = 2`, `WORKER_ILLNESS_DURATION_DAYS = 3`), while `invariants-foundation.ts:443-446` accepts 1..4. The 1-day value is only reachable after a Night decrement, which is correct, but the two ranges are not visibly derived from one constant.
- Fix: publish one shared bound (e.g. `WORKER_ILLNESS_MAX_DAYS = 4`) used by both the roll and the invariant.
