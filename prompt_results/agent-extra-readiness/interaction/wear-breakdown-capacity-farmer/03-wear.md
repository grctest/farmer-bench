# 03 — Wear

## Scope

After real work through `end_phase`, does `applyMachineWear` decay condition and
does capacity respond before grounding?

## Contract (docs)

- `lat.md/machinery-labor.md#Machinery wear`: `applyMachineWear` updates
  condition; `breakdownHazard` / `rollBreakdown` model failures;
  `machineWorkRateFactor` returns 0 below `GROUNDED_CONDITION` (40).
- `lat.md/scheduler.md#Capacity`: capacity is derived from the serviceable fleet,
  so condition loss that reaches grounding removes a slot.

## Source trace

- `src/farmbench/engine/machinery.ts#applyMachineWear` (L252): wear points =
  `min(5, hours * wearFactor * 0.1) * weatherMultiplier * (1 + overloadUplift)`;
  writes `condition`, `engineHours`, and `withRecomputedResale`.
- Live caller: `src/farmbench/engine/machinery-system.ts#createMachinerySystem`
  (L549, L570) — called on a machine whose bound order progressed on
  `clock.ticks`, with `wearFactor` from cold/fuel/fouling multipliers.
  Also `src/farmbench/tools/registry/inputs.ts` (L998, wagon wear) and
  `src/farmbench/tools/livestock/registry-livestock.ts` (L1855, parlor wear).
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` — slot
  count excludes `machineGrounded` (condition < 40) via
  `groundedMachineCountForState` (L154).
- `src/farmbench/engine/machinery.ts#machineWorkRateFactor` slows progress in the
  40–69 band and returns 0 below 40 (live callers:
  `scheduler/index.ts`, `crop-operations.ts`, `machine-capability.ts`).

## Runtime evidence (seed 1)

`probes/probe-02-wear-breakdown.seed1.ts`:

- Activated a `till` order on `F-001` (40 ac) with
  `row_crop_tractor_150` + `field_cultivator_15ft`, `W-owner`.
- One `end_phase` (`morning → afternoon`, tick 0) produced:
  - `engineHours` 5800 → **5804.997** (≈5 field hours)
  - `condition` 55 → **54.7501** (0.25 points; matches
    `hours 5 * wearFactor 0.5 * 0.1` for a warm day)
  - a real ledger debit of **500c** to `repairs` memo `WO-001 costs`
    (`scheduler/index.ts` ~L2160-2226: `wearCents = wearHoursValue * 100`)
  - the order reached **65.5%** progress and then paused on a real **machine
    breakdown** (same tick — see 04)
- Capacity before/after the tick: 10 → 9 machines (the broken unit is excluded
  by `outOfService`, not by condition yet).

Condition-driven slot removal was confirmed by the grounding branch:

`probes/probe-02-wear-breakdown.seed1.ts` step 3 sets
`utility_tractor_75.condition = 30` (state injection) and reads:

- `get_action_capacity` → `machines: 8` (from 9, the injected machine disappears)
- `get_machinery_status` → `grounded: true`
- `get_observation.infrastructure.machines` →
  `{condition:30, grounded:true, available:false, enablingTool:'repair_machine'}`
- `activate_work_order` on that unit → `MACHINE_OUT_OF_SERVICE`
  `reason:'grounded_until_serviced'`.

## What works

- Wear is live and proportional (`hours`, weather, overload/fouling multipliers
  all flow through `applyMachineWear`).
- Wear posts a real `repairs` debit per work tick.
- A grounded machine is removed from machine slots and refused by activation —
  capacity follows condition before and at the 40-point grounding line.

## Gaps

- Wear is only applied to machines bound to an order that **progressed this
  tick** (`operatingOrder.lastProgressTick === clock.ticks`); idle machines never
  wear. This matches the docs, but an agent that leaves a machine idle never sees
  condition move (no finding — expected).
- Condition loss between 100 and 40 does not reduce the slot count; it only
  slows work via `machineWorkRateFactor` (0.8–1.0). The prompt's "does capacity
  respond before grounding" is therefore: **slot count no, work-rate yes**
  (`crop-operations.ts` `areaRateAcH`, `scheduler/index.ts`). This is a design
  characteristic rather than a break, but the `get_action_capacity` readout does
  not expose the rate penalty, so an agent cannot see the slowing effect there.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: wear decays condition and feeds capacity; pre-grounding effect is
  work-rate only
