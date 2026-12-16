# Stage 5 - Lay-up

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `MACHINE_LAY_UP_NOTICE` is emitted both by the Night pass
  (`src/farmbench/engine/machinery-system.ts`, machinery-system.ts:2527) and by
  the `lay_up_machine` tool (`src/farmbench/tools/registry/machinery-logistics.ts`,
  machinery-logistics.ts:1736).
- `lay_up_machine` is a public tool in the standard tool set; `lat.md/machinery-labor.md#Acquisition and auctions`
  states it lays machines up in `standard` runs via the shared night pass, and
  `machineLaidUpForYear` is read by capacity (capacity.ts:377), so a laid-up unit
  gives back its slot.
- Cold-exposure comparator notices show exposed-versus-laid-up loss
  (`machineColdExposureComparator`; observe-views.ts:5140-5161).

## What is broken or missing

- The lay-up notice is emitted in a standard season, but the economic decision to lay up (avoided cold wear vs. lost capacity) is only a comparator notice; the agent must decide without a priced trade-off row.
- A laid-up machine is excluded from capacity for the year, but the lay-up request is a flag (`layUpRequested`) that the Night pass applies - so the slot does not free in the same phase as the tool call.

## Fix

- Return the projected slot change from `lay_up_machine` and publish the lay-up window (days until freezing season, `daysUntilFreezingSeason`) with the comparator so the decision is timely.
