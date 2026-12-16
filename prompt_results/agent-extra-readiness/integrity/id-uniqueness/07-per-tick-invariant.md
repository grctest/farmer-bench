# Stage 7 — Per-tick invariant

Question: call `assertStateInvariants` at each validated tick and record any duplicate-id failure.

## What works

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs at every tool commit, Night close, run creation/restore and persisted snapshot read (see the fail-fast audit), and a duplicate id in any checked collection throws a `TypeError` that rejects the commit.
- The dispatcher surfaces the failure as a `VALIDATION_ERROR` envelope with `reason: 'INVARIANT_VIOLATION'`, so the agent observes it.

## What is broken or missing

- Because the hub only sees the current state, a recycled id passes the invariant silently as long as no duplicate exists *right now*. The probe described by the prompt (snapshotting id sets across a sell/re-buy pivot) is the only way to catch it, and no such committed probe exists (F3).

## Evidence

- Source-verified: `dispatcher.ts` lines 1608–1640; `invariants.ts`.
