# Stage 5 - Work gating

Prompt stage 5: does a work order bind and run with an empty tank, or does the
scheduler pause it until refuel?

## What works

- **Binding is gated.** Queued dispatch filters machines through
  `machineCapabilityVerdict`, which refuses `fuelTankL <= FUEL_TANK_RESERVE_L`
  with `FUEL_EMPTY` and `enablingTool: 'refuel'`
  (`scheduler/machine-capability.ts:293-305`; `capableMachineIds`
  `scheduler/index.ts:1203-1222`), and also refuses implements that need fuel
  but have none (`306-320`).
- **Active orders are paused when dry.** The machinery pass marks a machine
  `dry` when the draw hits the reserve and pauses the bound order with
  `machine refuel - tank dry` (`machinery-system.ts:276-280`, `430`,
  `598-606`), which the observation and alerts render with `refuel` as the
  enabling tool (`observe-views.ts:2004`, `2018`, `4281-4317`).
- **The resume advisor exists** (`get_work_order_resume`,
  `tools/registry/scheduler.ts:1161-1225`).

## What is broken or missing

1. **A work order can run one full phase on an effectively empty tank
   (FR-02).** The gate is only `<= 5 L`. At 5.1 L the order dispatches, works
   the phase, and the tank draw is capped while the scheduler charges the full
   burn. The pause happens afterwards, in the machinery pass.
2. **Resume paths do not check fuel at all (FR-03).** The scheduler's resume
   loop (`scheduler/index.ts:1710-1740`, `1796-1810`) checks field
   trafficability, machine condition, `outOfService` and grounding, but not the
   tank; `resumeContextFor` (`tools/registry/scheduler.ts:1530-1549`) has no
   fuel gate either. An order paused for a dry tank can be resumed by the agent
   or by `autoResumeDecision` and will work another phase before being paused
   again.
3. **`get_work_order_resume` does not report the fuel state or the recovery
   tool**, despite the prompt's requirement; its output carries only the
   decision code/reason (`tools/registry/scheduler.ts:1190-1225`).

## Fix

- Gate progress on `fuelTankL - requiredBurn > FUEL_TANK_RESERVE_L` (FR-02).
- Add the tank check to both resume loops and to `resumeContextFor`, reusing
  `machineCapabilityVerdict` so one gate covers dispatch and resume (FR-03).
- Publish `fuelTankL`, `reserveL`, `usableL`, `dry` and `enablingTool` in the
  resume readout.
