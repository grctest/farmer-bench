# Stage 6 — Consequence

Question: do blocked or forced work cause actual breakdowns, delays and costs?

## What works

- **source-verified** a blocked order is paused with a reason and releases its operator and
  machine; a delayed pass pushes the crop calendar (GDD only accrues while trafficable) and
  can miss planting windows priced by `calibratedPlantingYieldFactor`.
- **source-verified** forced work raises wear and fuel (see [05](05-wear-and-fuel.md)), and
  wear raises breakdown probability through `breakdownHazard` in the machinery Night pass;
  a breakdown pauses orders and needs a paid repair.
- **source-verified** the scheduler posts work-order fuel/wear costs per progressed order
  (`postWorkOrderCosts`) and reverses them exactly once if the completion cannot settle
  (`reverseWorkOrderCosts`).

## Gaps

- There is no direct evidence field linking a breakdown to the wet pass that caused it; the
  agent sees wear/condition changes, not attribution.
- Pushing through mud does not (on this path) add compaction; compaction is written by field
  operation completion (see the wet-traffic-compaction audit), so the two consequences are
  split across systems.

## Fix

- Stamp the last pass's terrain uplift on the machine record so a breakdown can be attributed.
