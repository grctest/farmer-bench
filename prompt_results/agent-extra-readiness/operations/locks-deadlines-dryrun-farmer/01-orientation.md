# Stage 1 — Orientation

Question: do observations surface deadlines and any active three-strike locks before the agent acts?

## What works

- **source-verified** `engine/observe.ts` publishes a typed `deadlines: readonly DeadlineObservation[]`
  slice (observe.ts:3433,4074,4687) with `deadlineDay`, `enablingTool`, severity and bounded
  record ids (observe.ts:2071-2095), plus optional per-record `deadlineDay` fields.
- **source-verified** the observation is rebuilt from state on every call
  (`buildObservation`), so a deadline that moves is visible at the next read.

## Gaps

- **Active locks are invisible.** `session.lockedCalls` (`runner/dispatcher.ts:292`) exists only
  in the session; `observe.ts` publishes no lock field, so an agent cannot see that a call is
  locked until it retries and receives `LIMIT_REACHED`. The dispatcher does list pending locks in
  a telemetry helper (`dispatcher.ts:632-636`) but that is not in the observation.

## Fix

- Add `activeLocks: [{ failureKey, lockedUntilPhase }]` to `buildObservation` (session-scoped input via the dispatcher), or a `get_session_state` read as in the batch-rollback audit.
