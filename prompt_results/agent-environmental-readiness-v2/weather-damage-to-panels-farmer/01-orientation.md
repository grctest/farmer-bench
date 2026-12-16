# Stage 1 — Orientation

Question: does the agent see panel and structure condition?

## What works

- **source-verified** `get_enterprise_status` (`src/farmbench/tools/registry/diversification.ts`,
  order 133) maps each energy site to a row carrying `condition` (from the matching
  `state.structures` record), `capacityKw`, `conditionFactor` via
  `energyCapacityFactor(condition)`, and `solarMjToday` from the live weather read.
- **source-verified** structure records on `FarmState.structures` carry `condition`,
  `resaleValueCents`, `stormDamagePct`, `lastStormDamageDay` and `cause`; the observation
  tail projects `stormDamagePct` (`src/farmbench/engine/observe-views.ts:2817`).
- **source-verified** machine and structure storm damage also feed `repair_structure` /
  `repair_machine` recovery tools, so a condition read is actionable.

## Gaps

- There is no dedicated `get_structure_status`; the agent must read structures through
  enterprise status or a desk projection. A damaged barn unrelated to an energy site is
  easy to miss.
- `conditionFactor` is shown but the expected kWh/revenue loss from it is not; the agent
  must infer `kWh × condition/100`.

## Fix

- `src/farmbench/tools/registry/diversification.ts#get_enterprise_status`: publish
  `expectedKwhAtCondition` and `expectedRevenueAtCondition` beside `conditionFactor`.
