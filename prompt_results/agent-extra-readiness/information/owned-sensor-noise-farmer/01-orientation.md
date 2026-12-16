# Stage 1 — Orientation

Question: do observation tools surface purchasable sensors, their noise effect and the `buy_sensor` enabling tool?

## What works

- `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot` (invoked by the info-economy status entry) returns `sensors: activeSensors(info.sensors, current)`, `installedSensorCount`, subscriptions, and the catalogue via `catalogue()` which includes `SENSOR_CATALOG` (source-verified).
- `buy_sensor` is registered in `infoEconomyToolEntries`; its success payload reports `sensor`, `kind`, `quantity`, `fieldId`, `costCents`, `ownerHours`, `noiseMultiplier` and the installed records (lines ~400–420).
- `src/farmbench/engine/observe.ts#buildObservation` publishes the info slice with `noiseMultiplier` from `subscriptionNoiseMultiplier` and `coveredSourceIds`, plus `availableSubscriptions`.

## What is broken or missing

- The observation's info slice does not publish the active **sensor** noise multiplier or an owned-sensor list; an agent must call the info status tool. `get_advice` publishes `marketSensorMultiplier` only for price reads and `observationFidelity` overall.
- No sensor NAV line is shown in any readout; `sensorCapitalCents` is private to scoring (`src/farmbench/engine/scoring.ts` line 362) and only appears inside total NAV.

## Evidence

- Source-verified: `info-economy.ts` lines 100–170 and 340–420; `observe.ts` info view (lines ~4140–4240).
