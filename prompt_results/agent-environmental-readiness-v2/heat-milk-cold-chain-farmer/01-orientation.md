# Stage 1 - Orientation

Can the agent see ambient heat, herd milk status, bulk-tank temperature and
cooling capacity early enough to protect the load?

## What works

- **Ambient heat.** `runWx.tMaxC` is the day's heat signal and the dairy tick
  receives it (`livestock-tick.ts:1534`); `get_dairy_status` publishes the same
  `ambientC` resolved through `weatherForRunDay` (`animal-care.ts:1936-1949`).
- **Tank temperature and dump share.** `bulkTankObservation`
  (`dairy-operations.ts:515-528`) is the single read authority: head-weighted
  tank temperature via `headWeightedTankTempC` (`495-513`), `coolingOk`
  (`tankCoolingOk`, <= 4 C) and the graded `dumpShare` (`tankDumpShare`,
  `642-655`). It is used by the observation (`observe.ts:302`,
  `observe-views.ts:3487, 4686`), `get_dairy_status`
  (`animal-care.ts:1932-1934`) and the sale gate
  (`registry-livestock-sales.ts:941-945`).
- **Cooling capacity.** `get_dairy_status` publishes the effective `cooler`
  from `coolerForHerdWithTank` (tank condition and thermostat lapse applied),
  `requiredCapacityCPerTick` from `requiredCoolerCapacityCPerTick`, and
  `holdsTarget` (`animal-care.ts:1920-1949, 2292-2293`). The earlier run's
  finding that `holdsTarget` ignored condition/thermostat no longer reproduces.
- **Alerts.** A warm-tank alert fires above 3 C with
  `enablingTool: manage_dairy action:cool_tank` (`observe-alerts.ts:1696`), and
  a dumped-load alert uses `tankDumpNotice` with `enablingTool: manage_dairy`
  (`observe-alerts.ts:1742-1758`).

## What is broken or missing

1. **The stored tank temperature is only written at Night.** `tankTempC` is
   persisted in the Night finalize (`livestock-tick.ts:1781`), so daytime reads
   (`bulkTankObservation`, the `dairy:tank` alert, the sale gate) see the last
   night's value while the current day's ambient heat is already known. An
   agent cannot see intraday warming.
2. **No enabling tool on the status read when the target is missed.**
   `get_dairy_status` attaches an `enablingTool` only for withdrawal/antibiotic
   blocks (`animal-care.ts:2322-2340`); a false `holdsTarget` or a positive
   `dumpShare` carries no `service_cooler`/`cool_tank` hint.
3. **The warm-tank alert threshold is the target, not a warning band.**
   `> 3 C` fires on any normal summer drift, which may train an agent to ignore
   it before the 4 C gate and the 9 C dump line.

## Fixes

- Persist or project an intraday tank temperature (or publish the projected
  next-tick value from `nextTankTempC` with today's ambient).
- Add `enablingTool` (`manage_dairy action:service_cooler` or `cool_tank`) to
  `get_dairy_status` when `holdsTarget` is false or `dumpShare > 0`.
- Use a warning band (for example 3.5 C) distinct from the target.
