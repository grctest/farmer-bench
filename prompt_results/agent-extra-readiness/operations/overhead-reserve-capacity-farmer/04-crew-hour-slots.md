# 04 — Crew-hour slots: does `availableCrewHours` bound the operator slots?

**Result: works in dispatch; the tool's slot count is not netted when a hand
is already bound.**

## Live path

- `availableCrewHours` (`src/farmbench/engine/scheduler/capacity.ts#availableCrewHours`)
  is `max(0, crewHours - reservePhaseShareHours(...))`.
- Its live callers:
  - `crewHoursAfterReserves` → `crewSlotsAfterReserves` → `createSchedulerSystem`
    → `runScheduler` (`src/farmbench/engine/scheduler/index.ts`) and
    `activateOperationWorkOrder` (`src/farmbench/tools/registry-work-order-activation.ts`).
  - `herdWorkPhaseHours` in `src/farmbench/engine/herd-work.ts` →
    `herdWorkCompletionGate` → the herd-work completion tool path. A muster
    session is refused with `CAPACITY_EXCEEDED` when the remaining phase hours
    are below the session's published hours.
- `crewSlotsAfterReserves` converts the after-reserve hours to slots by
  `slots = crewHours > 0 ? effectiveCrew : 0` (`capacity.ts#crewSlotsAfterReserves`).
  The reserve therefore removes *hours* from the phase and only collapses the
  slot count when the productive budget is zero — the documented behaviour
  ("A held reserve never consumes a worker slot; only a zero productive-hours
  budget collapses dispatch" in `runScheduler`).

## Probe evidence

`probes/probe-01-orientation-and-reserve.seed1.out`:

- morning `crewHours = 6`, reserve share `0.34`, `availableCrewHours = 5.66`,
  `crewSlotsAfterReserves.slots = 1`.
- `capacityTruthView` reports `crewHours: 5.66, slots: 1, dispatchSlots: 1`.

`probes/probe-02-overload-and-net.seed1.out` Part A:

- with `WO-001` active on `W-owner`, `capacityTruthView.dispatchSlots = 0`
  (the one operator slot is consumed), but `get_action_capacity.schedulableCrew`
  still reports `1`.

## What the agent should see instead

`get_action_capacity` should report free operator slots (crew-after-reserve
minus bound operators) — see finding F1. Today the agent must diff
`boundMachines` / `active` itself, which is what the audit had to do.

## Delivery check on hours

`probes/probe-02` does not change this: over-binding is impossible because
`remainingCrewHours` is decremented by each completed order's hours
(`runScheduler`), and the per-order slice is
`orderFieldHours = min(fieldHours, remainingCrewHours / max(1, availableSlots))`.

## Evidence classes

`source-verified`, `runtime-probed` (`probe-01`, `probe-02`), `test-verified`
(`p2-capacity-night-controls.test.ts`, capacity filter, 5/5 pass).
## Post-fix (2026-12-31)

Resolved: `get_action_capacity` now nets `boundOperators` into `schedulableCrew`/`schedulableBindableCrew`, publishes `truckSlots`/`truckSlotsBound`/`truckSlotsFree` and `dispatchSlots`, and distinguishes `phaseCrewHours` from `availableCrewHours`; `schedulableCrewSlots` now matches dispatch. See [README.md](README.md) and [findings-and-fixes.md](findings-and-fixes.md#implementation-status-post-fix-verification-2026-12-31).
