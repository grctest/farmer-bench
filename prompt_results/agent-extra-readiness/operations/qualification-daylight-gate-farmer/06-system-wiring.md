# Stage 6 — System wiring

Question: does `createSchedulerSystem` wire these gates into the live scheduling pass?

## What works

- **source-verified** `createSchedulerSystem` (`scheduler/index.ts:2290`) derives live resources, calls `runNightAutomations` at Night, then `runScheduler`/carry-over passes; the dispatch inside `runScheduler` applies the qualification gates (stage 2), the daylight budget (stage 4), machine/truck slots and the reserve.
- **source-verified** `scheduler` is a canonical tick system (`tick.ts:26-43`) assembled by `createStandardSystems`, and the dispatcher's activation gate is the second enforcement point for tool-driven bindings.
- **source-verified** the gates are not advisory: an unqualified bound operator pauses the order, and an unqualified candidate is not selected (`scheduler/index.ts:900-960,1280-1330`).

## Gaps

- Two parallel qualification authorities exist: `operatorQualifiedForOperation` (scheduler) and the inline checks in `activateOperationWorkOrder` (activation.ts). They agree today on fatigue/certs but are maintained separately.

## Fix

- Have the activation gate call `operatorQualifiedForOperation` (or a shared lower-level helper) so the two cannot drift.
