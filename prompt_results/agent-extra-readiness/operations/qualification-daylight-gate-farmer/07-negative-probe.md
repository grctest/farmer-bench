# Stage 7 — Negative probe

Question: assign an unqualified or fatigued operator; does the order stay queued, not bound?

## What works

- **source-verified** the activation tool refuses with `NOT_CERTIFIED`, `INSUFFICIENT_SKILL`,
  `OPERATOR_EXHAUSTED`, `DAILY_HOURS_EXCEEDED`, `OWNER_HOURS_EXCEEDED` or `NO_OPERATOR`
  (`registry-work-order-activation.ts:280-350,176-190`), returning the unchanged state.
- **source-verified** auto-dispatch leaves the order queued when no qualified operator is free:
  `operatorId === undefined` routes to the queue/preempt branch (`scheduler/index.ts:1300-1350`).
- **source-verified** an already-active order whose operator becomes exhausted pauses on the next tick with zero progress (`:860-905`).
- **committed-artifact** dispatcher tests exercise the `NOT_CERTIFIED`/`NO_OPERATOR` matrix
  (`tests/unit/runner/dispatcher-tool-matrix.test.ts`).

## Gaps

- The refusal codes are raised by two different layers with different payload shapes, so a probe comparing them must normalize.

## Fix

- Share one refusal payload shape for operator ineligibility.
