# System wiring

## Scope

Does `createSchedulerSystem` wire these gates into the live scheduling pass?

## Contract

- `createSchedulerSystem` (`src/farmbench/engine/scheduler/index.ts:2299`) is the tick system named `scheduler`.
- `createStandardSystems` (`src/farmbench/engine/systems.ts:231-260`) unconditionally registers it, so every assembled run/session includes it.
- On each tick `createSchedulerSystem` derives `resources = capacityResourcesForState(...)`, computes `capacity = phaseCapacity(completedClock, resources)`, and calls `runScheduler(working, capacity.fieldHours, ...)` (`src/farmbench/engine/scheduler/index.ts:2315-2325`, `2547`).
- `runScheduler` (`src/farmbench/engine/scheduler/index.ts:662`) is the single dispatch/progression pass:
  - active loop re-validates operator qualification (`956`) and fatigue (`868-892`);
  - queue dispatch chooses an operator through `operatorQualifiedForOperation` (`1298-1383`) and uses `selectNextQueuedOrder` (`1256`);
  - night resume checks the same gate (`1830`, `1932`, `1942`, `2273`).
- `get_action_capacity` (`src/farmbench/tools/registry/scheduler.ts:194`) and `buildObservation` (`src/farmbench/engine/observe-views.ts:7930-7951`) derive capacity from the same `capacityResourcesForState`/`phaseCapacity` authorities, so dispatch, quota readout and observation agree.
- `lat.md/scheduler.md#Scheduling loop` documents this as the live wiring.

## Runtime evidence (seed 1)

Probes: `probes/probe-gates.seed1.ts|out`, `probes/probe-queue.seed1.ts|out`, `probes/probe-limits.seed1.ts|out` — each calls `createSchedulerSystem` directly with the same options the standard system uses and observes the gate results. Focused test: `tests/unit/engine/queue-discipline.test.ts` (12 pass, 0 fail).

- The scheduler tick left an unqualified spray order queued while binding an eligible till order to a qualified hand.
- A fatigued owner/hand was not bound (`OPERATOR_EXHAUSTED` on the tool path; queued dispatch fell back to a qualified operator or stayed queued).
- No dispatch occurred at `fieldHours = 0` without daylight; an active order progressed only when `fieldHours > 0`.

## What works

- Both gates are wired into the exact production system factory; there is no dead path or test-only wiring.
- One helper (`operatorQualifiedForOperation`) is shared by scheduler dispatch and the activation/resume tool paths, so there is no duplicated gate logic that could drift.
- The same `phaseCapacity` object drives dispatch hours, `get_action_capacity` and observation capacity.

## What is missing

- The tool-level explicit activation path is not covered by the scheduler's daylight dispatch guard (see [04-daylight-gate.md](04-daylight-gate.md)); wiring is complete for the tick, not for the tool.
- `get_action_capacity` does not expose `daylightHours`/`fieldHours` even though it computes `phaseCapacity` (see [01-orientation.md](01-orientation.md)); that is a readout gap, not a wiring fault.

## Verdict

**Works.** `createSchedulerSystem` is the live tick entry point and wires qualification, fatigue and daylight into dispatch and progression.


---

**Implementation status (post-fix):** the gaps recorded in this stage are fixed and verified; see [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md#implementation-verification-post-fix).
