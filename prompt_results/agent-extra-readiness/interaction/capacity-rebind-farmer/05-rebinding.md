# Stage 5 — Rebinding

**Verdict:** WORKS — the suspected frozen snapshot is not present
**Evidence:** source-verified; runtime-probed: none (no fixed-seed before/after
re-run was performed per operator constraint).

Question: re-running the same fixed-seed phase after a purchase, do dispatch slots
expand instead of reading a session-start snapshot?

## What works

- **There is no session-start capacity snapshot.** The boot-time call
  `src/farmbench/runner/dispatcher.ts:427-430` invokes `phaseCapacity(...)` but
  discards the result; it is an input validation, not a cached budget.
- **Every consumer re-derives from current state:**
  - dispatcher tool context:
    `src/farmbench/runner/dispatcher.ts:1537-1542`
    (`capacityResourcesForState(session.run.state, session.capacityResources)`);
  - scheduler tick: `src/farmbench/engine/scheduler/index.ts:2292-2296` in
    `createSchedulerSystem`, then `:676-680` inside `runScheduler`;
  - `get_action_capacity`:
    `src/farmbench/tools/registry/scheduler.ts:201-205`;
  - observation: `src/farmbench/engine/observe-views.ts:5325`;
  - herd work: `src/farmbench/engine/herd-work.ts:212-216`;
  - work-order handlers: `registry-work-orders.ts:2721-2723`,
    `registry-work-order-zones.ts:279-281`,
    `registry-work-order-activation.ts:155`.
- **The base passed through `createSession` cannot freeze binding fields.**
  `options.resources` (`dispatcher.ts:436`, `systems.ts:162`) reaches
  `capacityResourcesForState` as `base`, but crew/machines/trucks/nightLights/
  fatigue/slipRisk/sleepDebt/effectiveCrewHoursFactor are all overwritten from
  live state (`capacity.ts:385-407`). A purchase persisted on tick N is therefore
  visible to dispatch on tick N and later. `lat.md/scheduler.md#Scheduling loop`
  ("derived once per tick so the capacity snapshot ... agree[s] with
  `get_action_capacity`") matches the code.

## What is broken or missing

- **One override survives: `base.overheadReserveHours` (finding L1).** Because
  `capacity.ts:386` spreads `base` and `resolveOverheadReserveHours`
  (`capacity.ts:824-825`) honours an explicit value, a caller that passed one at
  `createSession` keeps it across purchases. The live default path supplies
  `DEFAULT_CAPACITY_RESOURCES` (no such field), so the persona is unaffected; the
  docs explicitly allow setting it to 0 for an unreserved schedule
  (`capacity.ts:70-76`), so this is an intentional authority, not a hidden cache.
- **Throughput effect is delayed by existing bindings.** Extra slots raise
  concurrency only for unbound queued orders; already active orders keep their
  machine/operator (`scheduler/index.ts:1264-1271`). This is correct, but the agent
  has no before/after readout to attribute the delay (findings M1/L4).
- **No paired evidence artifact (finding L4).** Nothing committed isolates a
  same-seed ±1-machine comparison.

## Fix

- Drop `overheadReserveHours` from the `createSession` base path, or strip it in
  `capacityResourcesForState` on live calls
  (`src/farmbench/runner/dispatcher.ts:411, 468`,
  `src/farmbench/engine/scheduler/capacity.ts:386, 824-825`).
- Add a paired same-seed ±1-machine scripted scenario or a focused unit comparison
  of `phaseCapacity`/`availableSlotsFor` before and after a fleet mutation.
  (This audit did not run tests; the fix is a recommendation only.)
