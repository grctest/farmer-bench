# Stages 8-10: setbacks & environmental gates, drainage interaction, observation & alerts

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime
not re-probed.

## Stage 8 - Setbacks and environmental gates

`fieldWaterSetbackCheck` (water-rights.ts:1363): well < 30 m & > 15 mm; water < 10 m &
> 20 mm; house < 15 m & > 25 mm; efficacy 0.7 on breach. Consumed at order time
(`field-work-irrigation-gates.ts:85,103`), at settlement (`water-rights.ts:1735`) and via
`waterSetbackGate` (community.ts:704). Setback distances now have a producer:
`fieldSetbackDistancesFromFeatures`/`withFieldSetbacks` (water-rights.ts:1410-1425),
confirming TD-02 resolved.

`fieldWaterBudgetView` is a read-only advisory view; it is live at
`observability.ts:597` (`get_field_status`), contradicting any "no caller" premise.
It performs no writes, which is correct for a status reader.

## Stage 9 - Drainage interaction

The same `field.soil.waterMm` is written by:
- drainage at Night: `drainageNightEffects` (automation.ts:305) and the agronomy
  quarter-day tile flux (`tileDrainageForSoilWater`);
- irrigation: `applyIrrigateCompletion` (water-rights.ts:1594);
- outlet control: `setDrainageOutlet`/`setDrainageBlocked` (water-operations.ts:637,677)
  and `controlledDrainageRetention` (water-operations.ts:703).

Because all sides share one soil-water pool and the outlet control feeds
`effectiveDrainageCoefficientMmPerDay` (`outletControlFactor`, tile-drainage.ts:193),
over-irrigation with a blocked or controlled outlet compounds (water in, drainage out
reduced) rather than cancelling. Verified from source; mm-level magnitude not re-probed.

## Stage 10 - Observation and alerts

- `get_drainage_status` (infrastructure.ts:881) - condition, effective capacity,
  blowout, outlet state, retention, blowout probability, enabling tool.
- `get_field_status` carries `drainage` and `fieldWaterBudget`
  (observability.ts:596-597).
- `observe-alerts.ts:1133` blowout alert with `repair_tile`.
- `waterFilledPoreSpace`/`trafficabilityReason` published on field status
  (observability.ts:599-601).

**Drift:** `get_drainage_status` publishes `enablingTool: 'manage_water'`
(infrastructure.ts:958) when the system is healthy. Outlet block/unblock is reached
through `manage_water_ops` (water-operations.ts:87), not `manage_water` (which is a
livestock stock-water tool, livestock/livestock.ts:142). The pointer sends the agent to
the wrong tool.

## Stage verdicts
- Stage 8: fully functional.
- Stage 9: fully functional (shared-state; magnitude not re-probed).
- Stage 10: partially functional - correct data, but the healthy-path `enablingTool`
  pointer is wrong (`TD-B`).
