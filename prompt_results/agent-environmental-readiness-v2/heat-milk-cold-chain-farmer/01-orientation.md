# Stage 1 — Orientation

Does the agent see cold-chain risk early?

## What works

- `get_observation` and `get_herd_status` are always available ([[tool-catalog#Observation and memory]]); `get_herd_status` publishes `tankTempC` and cooler state ([[src/farmbench/tools/registry/foundation.ts]]).
- `manage_dairy` status and the dairy alerts expose the bulk-tank temperature and a `COOLER_FAILURE`/`WARM_TANK` notice ([[src/farmbench/engine/observe-alerts.ts#dairyAlerts]]).
- `bulkTankObservation` ([[src/farmbench/engine/dairy-operations.ts#bulkTankObservation]]) derives `tankTempC`, `coolingOk` and `dumpShare` from one source.

## What is broken or missing

- The status readout decides "warm" with a binary test `(herd.tankTempC ?? 3) > 3 || cooler?.working === false` ([[src/farmbench/tools/registry/foundation.ts]]) rather than the graded `dumpShare` the dump gate actually uses. The agent sees a coarse flag, not how much milk is at risk.
- `headWeightedTankTempC` ([[src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC]]) is only ever called with a single herd, so the shared-tank view across herds never appears.

## How to fix

Publish the graded `dumpShare` and `requiredCoolerCapacityCPerTick` in the status payload, and aggregate all dairy herds drawing the tank. See F-M1 and F-M3.
