# Stage 1 — Orientation

Does the agent see the freeze threat before it bites?

## What works

- `get_observation` and the observe domain are always available ([[tool-catalog#Observation and memory]]), and `waterSystemStatus` ([[src/farmbench/engine/water-operations.ts#waterSystemStatus]]) publishes `freezeFraction`, `heaterEffective`, `failed`, `pumpServiceFactor` and `failedPumpAssetIds` in one read.
- `manage_water_ops status` ([[src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries]]) returns frost arms, the last three trough checks, heated troughs, active frost guards, pivot uniformity and drainage outlets.
- The herd reserve report ([[src/farmbench/engine/livestock-reserves.ts#reserveQualityReport]]) exposes `frozenWaterFraction`, `usableWaterL` and `waterDaysRemaining`, so an agent can see cover shrinking.

## What is broken or missing

- There is no forecast-facing freeze readout. `status` only replays past trough checks; nothing shows tomorrow's `tMinC` or the projected frozen share. The agent learns the freeze only after a check or after intake has already fallen.
- `reserveQualityReport` is fed `RESERVE_REPORT_INPUT` on the observation path ([[src/farmbench/engine/observe-alerts.ts#herdDecisionProjection]]) with `DEFAULT_ALERT_T_MIN_C = 10`, so the frozen share reads 0 on a real sub-zero night until a separate weather-aware caller is used. Orientation is effectively blind during a freeze.

## How to fix

Thread the seeded `runWx.tMinC` (regime-aware via `weatherForStateRead`) into `RESERVE_REPORT_INPUT` and add a `freezeForecast` block to `manage_water_ops status` with the next-day `tMinC`, projected `waterFreezeFraction`, and the enabling `manage_water_ops` heater action. See findings F-H2 and F-M1.
