# 03 Phase capacity

**Question:** is `phaseCapacity` the actual per-phase limit applied to orders?

## What works

- `phaseCapacity` (`src/farmbench/engine/scheduler/capacity.ts:470`) computes
  `windowHours`, `daylightHours`, `fieldHours` (window overlap with daylight,
  or full night window only with `nightLights`), `crewHours`
  (`windowHours * crew` with fatigue/onboarding multipliers), `machineHours`
  and `truckHours`. It rejects non-integer/negative resources.
- The scheduler tick books against this exact budget:
  `createSchedulerSystem` derives `resources` once, computes
  `capacity = phaseCapacity(completedClock, resources)` and passes
  `capacity.fieldHours` into `runScheduler` (`src/farmbench/engine/scheduler/index.ts`
  ~2309, ~2545). Inside `runScheduler`, `crewSlotsAfterReserves` and
  `availableSlotsFor` bound how many operators/machines may be bound
  (`scheduler/index.ts` ~716, ~1281, ~1361). A second order cannot bind while
  the slot budget is spent.
- The capacity tool reports the same figure (`get_action_capacity`,
  `src/farmbench/tools/registry/scheduler.ts:194-286`: `availableCrewHours`,
  `schedulableCrew`, `schedulableMachines`). The observation exposes the same
  per-phase board (`observe-views.ts` ~7920).
- Existing tests pin the limit: `tests/unit/engine/capacity.test.ts`,
  `tests/scheduler-capacity.test.ts`,
  `tests/unit/engine/p2-capacity-night-controls.test.ts` (dispatch cannot bind
  more operators than `schedulableCrewSlots`).

## Evidence from the seed-1 probe

`probes/probe-orientation-capacity.seed1.ts` derives the four phase boards on
seed 1, day 1:

| Phase | Window h | Field h | Crew h | Machine h | Truck h |
|---|---|---|---|---|---|
| morning | 6 | 5.497 | 6 | 60 | 6 |
| afternoon | 5 | 5 | 5 | 50 | 5 |
| evening | 4 | 0.497 | 4 | 40 | 4 |
| night | 9 | 0 | 9 | 90 | 9 |

`probes/probe-binding-seed.seed1.ts` scenario C proves the limit is enforced on
the live dispatcher: with `crew = 1` (owner only), a bound till order holds the
owner and a `plant_field` call is queued (`status: queued`,
`queuedReason: phase_capacity`) rather than bound. Cancelling the till order and
advancing one phase lets the scheduler bind the plant order on the next tick.

## What is broken or missing

- `phaseCapacity` is computed but the **labor** limit is enforced in slot terms
  (`crewSlotsAfterReserves`), not against accumulated phase crew-hours of orders
  already active in the phase. An active order does not decrement
  `availableCrewHours` hour-by-hour; the binding ceiling is one bound operator
  per employed hand. This matches the documented slot model, but an agent that
  reads `availableCrewHours` as "remaining hours" can be misled once orders are
  active.
- `schedulableCrewSlots` (a published helper cited in
  `lat.md/scheduler.md#Capacity`) has no production caller; the live path uses
  `crewSlotsAfterReserves`. Documented helper with no live caller (F5).

## Verdict

**Works.** `source-verified`, `runtime-probed`, `test-verified`.

