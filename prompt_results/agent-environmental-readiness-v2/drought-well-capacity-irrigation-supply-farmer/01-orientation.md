# Stage 1 — Orientation

Question: does the water readout expose drought severity, discounted well capacity and pumping energy before an order is planned?

## What works

- **source-verified** `get_water_status` and `get_field_status` publish the field water budget (`fieldWaterBudgetView`), well capacity in mm, used ML, annual permit limit, stage-weighted irrigation window advice and the drought severity carried on the state.
- **source-verified** `droughtOutletAdvisory` and the drought lot block are exposed on sale/water reads, and `waterPriorityAdvisory` publishes seniority and curtailment risk against persisted `priorityYear` and `droughtSeverityForState`.
- **source-verified** `irrigationEnergyCostCents` is the energy authority quoted in the water read.

## Gaps

- Neither the water budget view nor the irrigation window advises a per-pass kWh/cents estimate before the order; the agent must compute litres → kWh → cents itself.
- The 25% capacity discount factor is a code constant not published on the read.

## Fix

- `src/farmbench/engine/water-rights.ts#fieldWaterBudgetView`: include `droughtCapacityFactor` and an `estimatedEnergyCentsPerMm` read.
