# 08 — Evidence and settlement: does the reserve constrain settled work?

**Result: the reserve is live in the multi-day dispatcher loop; a full
fixed-seed 365-day run was not executed and is recorded as a limitation.**

## What settles through the loop

The capacity contract is one single source end to end:

- `capacityResourcesForState` → `phaseCapacity` →
  `resolveOverheadReserveHours` → `crewSlotsAfterReserves` →
  `runScheduler` (`src/farmbench/engine/scheduler/index.ts`) and
  `activateOperationWorkOrder`
  (`src/farmbench/tools/registry-work-order-activation.ts`).
- `runScheduler` turns the after-reserve crew hours into
  `orderFieldHours = min(fieldHours, remainingCrewHours / max(1, availableSlots))`
  and settles the work (`progressed` → `applyCropWorkOrderCompletion` →
  `recordCompletedWorkOrder` → fuel/wear postings).
- No second capacity model is charged: the reserve is charged once, in the
  crew-hour budget (`createSchedulerSystem` deliberately does not reduce
  `capacity.fieldHours` again).

## Multi-day dispatcher probe (`--seed 1`)

`probes/probe-04-capacity-pressure-days.seed1.out`: five simulated days, a
`get_action_capacity` call and two till-order activation attempts every
interactive phase.

- `availableCrewHours` is below `crewHours` in every phase by the reserve
  share (e.g. morning day 1: `crewHours 6`, `availableCrewHours 5.66`,
  `overheadReserveHours 1.36`; the reserve drifts with fleet/headcount state
  across days, 1.36 → 1.343).
- The real bound is always hit before the reported `schedulableCrew`: the
  first activation of the phase binds (`OK`, `active`), the second is refused
  with `MACHINE_BUSY`, then `MACHINE_OUT_OF_SERVICE` after the tractor breaks
  down, then `MACHINE_LAID_UP` by day 5. `schedulableCrew` stays `1` the
  whole time (F1).
- One order completed and settled over the window (`completedOrders: 1` of
  18 created; the rest were blocked by machine state, not by the reserve).
- The night phase does not hold an interactive phase: after the evening
  `end_phase` the clock advances through night to the next morning, so the
  fourth loop iteration reports `phase: "morning"` and `start_work_order`
  returns `PHASE_NOT_ALLOWED` — expected four-phase clock behaviour
  (`lat.md/scheduler.md#Scheduling loop`, `lat.md/simulation.md#Tick ordering`).

## Season-scale evidence (limitation)

The candidate 365-day scripted driver (`runScriptedFarmYears` in
`src/farmbench/runner/scripted.ts`) was queued for a `--seed 1` run and
aborted after several minutes without completing the year;
the published reference artifact `docs/reference/scripted-year-baseline.json`
shows seed 1 terminates with `harvestedCropLots: 0` and a negative NAV
(`profitCents: -23045970`), so it is not a clean demonstration of
reserve-bounded harvest settlement either. Year-scale evidence therefore rests
on the fixed-seed multi-day dispatcher probe above, the engine probes
(`probe-01`…`probe-06`) and the source chain. This limitation is recorded in
[verification.md](verification.md).

## What the agent would conclude

A rational agent reading `get_action_capacity` would:

1. see a positive `availableCrewHours` and `schedulableCrew: 1` each phase;
2. place one order and bind it;
3. place a second order and be told `MACHINE_BUSY`/`phase_capacity`, even
   though `schedulableCrew` still said 1;
4. never be able to see `truckSlotsFree` or `dispatchSlots`.

The reserve is real and settles; the reporting contract is the weak seam
(findings F1, F2, F4).

## Evidence classes

`source-verified`, `runtime-probed` (`probe-04` + `probe-01`/`02`/`03`),
`reference-artifact` (`docs/reference/scripted-year-baseline.json`).