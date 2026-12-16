# Stage 7 — Observation rebuild

Question: does `buildObservation` reflect deadline/lock state after each call?

## What works

- **source-verified** `buildObservation` is called per tool result through
  `observationWithSessionContext` in `invokeToolInternal` (dispatcher.ts:1051-1059), so the
  projected observation reflects the post-call state.
- **source-verified** deadlines are derived from state each build and diffed into
  `RecordChanges` (`observe.ts:4765` optionalChanges), so appearing/disappearing deadlines are
  visible.
- **source-verified** the observation is bounded (`boundToolResultData`, `MAX_TOOL_RESULT_BYTES`).

## Gaps

- Lock state lives in the session, not the state, so `buildObservation(state)` cannot see it and
  never reports it (stage 1). Round budget is reported on envelopes (`withCurrentRoundMetadata`)
  but not as a lock.
- Deadline proximity (days remaining, urgency) must be computed by the agent from `deadlineDay`
  and `clock.day`.

## Fix

- Thread a bounded `session` summary (locks, rounds left) into the observation projection and add `daysRemaining` to each deadline.
