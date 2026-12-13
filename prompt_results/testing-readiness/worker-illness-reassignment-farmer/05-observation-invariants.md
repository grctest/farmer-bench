# Step 5: observation and invariants

Docs: `lat.md/community-welfare.md`, `lat.md/invariants.md`,
`lat.md/tool-plumbing.md`. Source: `src/farmbench/engine/labor-system.ts`,
`src/farmbench/engine/observe-views.ts`,
`src/farmbench/engine/state/invariants-foundation.ts`.

## Trace

- Onset emits one `WORKER_ILLNESS` notice naming the worker and advising
  reassignment (`labor-system.ts:884-895`).
- The worker status projection publishes `illness` when present
  (`observe-views.ts:4106`), beside injury, fatigue and time off.
- The invariant gate validates `daysRemaining` is a safe integer in 1..4
  (`invariants-foundation.ts:450-453`) on every snapshot/night-close check,
  so an out-of-bounds or zero-day absence fails fast instead of persisting.
- Reassignment emits `WORK_ORDER_REASSIGNED` when a bound operator is
  replaced (`scheduler/index.ts:1388`), and a capacity shortfall notice
  otherwise (`:1364`).

## Evidence

The illness is observable (notice + status field), bounded (invariant), and
the reassignment is observable. Classification: **guarded**.
