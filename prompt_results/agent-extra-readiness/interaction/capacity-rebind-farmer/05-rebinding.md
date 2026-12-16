# Stage 5 - Rebinding

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Nothing is snapshotted at session start: `capacityResourcesForState` is called
  fresh in the scheduler tick (`src/farmbench/engine/scheduler/index.ts`,
  index.ts:676) and in `src/farmbench/runner/dispatcher.ts`
  (dispatcher.ts:427-429) before every tool-level capacity gate.
- The dispatcher passes `capacityResources` only as `base`
  (dispatcher.ts:411, 427-429); crew, machines, trucks, lights, fatigue and
  sleep debt are overwritten from state (capacity.ts:385-407).
- Herd work derives its own capacity from state (herd-work.ts:212-216), and the
  observation capacity slice derives at read time (observe-views.ts:5304).
- So a purchase on tick N is visible to dispatch on tick N and later; a before/
  after re-run of the same phase with more assets yields more slots.

## What is broken or missing

- A caller-supplied `base.overheadReserveHours` is honoured (capacity.ts:386,
  797). If an operator ever passes one, buying equipment would not change the
  reserve, though it changes assets.
- Work already bound keeps its machine/operator, so extra capacity raises
  concurrency only for unbound queued orders - the throughput effect is real but
  delayed by existing bindings.

## Fix

- In `createSession`, drop the `capacityResources` parameter or ignore its
  `overheadReserveHours` so the rebind guarantee has no override.
