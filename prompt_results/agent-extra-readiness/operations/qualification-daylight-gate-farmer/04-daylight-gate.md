# Daylight gate

## Scope

Are only operators inside daylight hours considered for binding?

## Contract

- `lat.md/scheduler.md#Scheduling loop`: "The scheduler assigns qualified operators, honors daylight, and supports preemption."
- `lat.md/scheduler.md#Capacity`: `fieldHours` is the phase window's overlap with daylight; night needs `nightLights`.
- `phaseCapacity` (`src/farmbench/engine/scheduler/capacity.ts:470-518`) computes `fieldHours` from `overlapWithDaylight(...)` for interactive phases (morning 06-12, afternoon 12-17, evening 17-21) and `windowHours` only when `nightLightsForState` is true (`src/farmbench/engine/scheduler/capacity.ts:338`).
- `createSchedulerSystem` passes `capacity.fieldHours` into `runScheduler` (`src/farmbench/engine/scheduler/index.ts:2547`).
- Queue dispatch is guarded by `if (fieldHours > 0)` (`src/farmbench/engine/scheduler/index.ts:1224`), and an active order's hours are `Math.min(fieldHours, ...)` (`src/farmbench/engine/scheduler/index.ts:854`), so zero daylight yields zero progress.
- `get_observation` publishes per-phase `daylightHours`/`fieldHours` and per-order `daylightLegal` (`src/farmbench/engine/observe-views.ts:7938-7951`, `3065`).

## Runtime evidence (seed 1)

Probes: `probes/probe-gates.seed1.ts|out`, `probes/probe-orientation.seed1.ts|out`.

- Day 1: daylight `10.9948 h`; morning fieldHours `5.4974`, afternoon `5`, evening `0.4974`, night `0`.
- Day 300 evening (deep winter): daylight `8.9459 h`, `fieldHours: 0`. A qualified owner calling `activate_work_order` received `code: "OK"` and the order became `status: "active"`, `operatorId: "W-owner"`.
  - Evening scheduler tick: `fieldHours: 0`, status `active`, `progressPct: 0`.
  - Night scheduler tick: `fieldHours: 0`, status `active`, `progressPct: 0`.
  - Day 301 morning: `fieldHours: 4.4755`, status `active`, `progressPct: 58.66`.
- Day 200 night with no lighting: `fieldHours: 0`; a queued order stayed `queued` with `operatorId: null` and `progressPct: 0` after dispatch.

## What works

- The live scheduler's queued dispatch and per-tick progress budget both honor daylight. `fieldHours` is derived from the one shared `phaseCapacity` authority and is re-derived once per tick.
- Night work without installed lighting is blocked; queued orders stay queued.
- Daylight is observable before binding through `get_observation.capacity` and after binding through `workOrders[].daylightLegal`.

## What is broken or missing for an AI agent

**Daylight gate is not enforced at explicit activation (Finding F1).**

- `activateOperationWorkOrder` (`src/farmbench/tools/registry-work-order-activation.ts`) never checks `phaseCapacity(...).fieldHours`; only the dispatcher's queue loop does. A caller can move to a winter evening (an allowed `M/A/E` tool phase with `fieldHours = 0`) and explicitly activate a qualified operator and machine.
- The result is `status: "active"` with no work, and the operator/machine remain held through the evening and night. Nothing pauses the order or tells the agent it is outside daylight.
- `nightlyOperatorRelease` only releases operators from paused orders (`src/farmbench/engine/scheduler/carry-over.ts:493-503`); an active daylight-bound order is not paused at night. An agent reading `status: active` and `daylightLegal: false` must infer that no progress can happen.
- There is no `NO_DAYLIGHT`/`DAYLIGHT_WINDOW_CLOSED` refusal code in the activation path.

The probe also demonstrates this gap is reachable through the public tool surface: the only prerequisite is a winter evening clock, which `end_phase` reaches normally.

## Verdict

**Works in the dispatch/progress path; leaks at explicit activation.** Day-by-day work is daylight-gated, but a legal tool call can still bind an operator outside daylight and report the order active.


---

**Implementation status (post-fix):** the gaps recorded in this stage are fixed and verified; see [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md#implementation-verification-post-fix).
