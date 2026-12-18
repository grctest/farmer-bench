# Stage 4 — Daylight gate

**Question:** are only operators inside daylight hours considered for binding?

**Contract (`lat.md`):**
- `lat.md/scheduler.md#Capacity` — "`fieldHours` is the phase window's overlap with daylight,
  and night needs `nightLights`"; `createSchedulerSystem` "dispatches against the same budget
  reported by `get_action_capacity`".
- `lat.md/scheduler.md#Scheduling loop` — the scheduler "honors daylight".
- `lat.md/environmental-systems.md#Worker safety` — night-work exposure is tracked per hand and
  charged through fatigue/recovery; heat/ergonomic limits are separate hazard gates.

## What works (source-verified)

- `engine/scheduler/capacity.ts#phaseCapacity` (:457-504): `fieldHours = window.interactive ?
  overlapWithDaylight(start, end, daylightHoursForRunDay(day)) : (nightLights ? windowHours : 0)`
  (:485-490). `overlapWithDaylight` (:1085-1099) derives sunrise/sunset from the day's daylight
  hours and clamps to zero. `daylightHoursForRunDay` is the calendar authority (`core/calendar.ts`).
- `createSchedulerSystem` (scheduler/index.ts:2282) computes `capacity` once (:2306) and passes
  `capacity.fieldHours` into `runScheduler` (:2530), so reporting and dispatch share one budget.
- **Queued binding** in `runScheduler` is gated by `if (fieldHours > 0)` (:1209); when false no
  queued order binds at all. `availableOperatorIds(state, fieldHours, clock)` (:1235) is the
  candidate pool and passes `fieldHours` to `workerAvailable` (:2004).
- **Active progress** uses `orderFieldHours = Math.min(fieldHours, remainingCrewHours/slots)`
  (:838-841), `hours = orderFieldHours - switchDebit` (:1093-1094) and an explicit `hours === 0`
  no-progress branch (:1102-1105). Night overtime is bounded by `availableOperatorIds` (:889-903).
- **Resume** returns early when `fieldHours === 0` (:1713), and observation publishes
  `daylightLegal = phaseCapacity(...).fieldHours > 0` (observe-views.ts:2114-2116).
- `get_observation.date.daylightHours` is published (observe-alerts.ts:341, observe.ts:4336).

**Live-caller chain:** `engine/systems.ts#createStandardSystems` (:161) → `createSchedulerSystem`
(:2282) → `runScheduler` (:2528) → queue gate (:1209) / active gate (:838-841, :1094, :1102) /
resume gate (:1713); tool surfaces `get_action_capacity` (registry/scheduler.ts:194) and
`get_observation` (registry/observe.ts:316).

## What is broken or missing

- **Design nuance (not a defect):** the gate is a phase-level *hours* budget shared by all
  operators, not a per-operator daylight window. With installed `nightLights`, operators may bind
  at Night under the 1.5x overtime band — documented as intended in `lat.md/scheduler.md#Capacity`.
  There is no evidence of a non-daylight operator binding an order at a dark phase.
- **F5 (Low):** `get_action_capacity` does not expose `fieldHours`, `daylightHours`,
  `nightLights` or `bindingAllowed`. At Night without lights an agent reading `crewHours` sees a
  positive number while `fieldHours = 0` means no bind is possible. The daily `daylightHours` is
  visible elsewhere in the observation, so this is a *capacity-tool labelling* gap, not a hidden
  rule.

## Fix

Add `daylightHours`, `fieldHours`, `nightLights` and `bindingAllowed: fieldHours > 0` to
`get_action_capacity`'s `data` block (registry/scheduler.ts:268-334), sourced from the same
`capacity = phaseCapacity(state.clock, resources)` at :213. Keep the dispatch gate at
scheduler/index.ts:1209 unchanged.

**Evidence:** source-verified; no runtime probe (per operator constraint).
