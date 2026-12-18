# Stage 1 — Orientation

**Question:** do observation tools surface purchasable sensors, their noise effect, and the `buy_sensor` enabling tool, before and after purchase?

## What works (source-verified)

- `lat.md/information-programs.md#Sensors and subscriptions` and `lat.md/tool-catalog.md#Info, compliance, and systems` promise a priced hardware catalog with published noise multipliers. `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` (lines 34–95) publishes five devices with `noiseMultiplier` 0.5–0.72, `costCents`, `installOwnerHours`, `lifetimeDays` and `coverageAcres`.
- `src/farmbench/tools/registry/observe.ts#get_info_network` (order 60, lines 1520–1534) returns `informationNetworkSnapshot(state)` from `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot` (lines 144–182), which includes `sensors: activeSensors(info.sensors, current)`, `installedSensorCount` and `catalogue.sensors` (the full `SENSOR_CATALOG`, multipliers included). So an agent that calls `get_info_network` sees both owned devices and purchasable devices with their noise effect.
- `src/farmbench/tools/registry/info-economy.ts#get_sensors` (order 79.5, lines 427–465) lists `activeSensors`, `expired`, `catalogue`, `catalogAuthority` and per-sensor residual values.
- `buy_sensor` is a real registered tool: it is spread into `src/farmbench/tools/registry.ts#TOOL_REGISTRY` via `...infoEconomyToolEntries` (line 145) and named in `src/farmbench/tools/registry.ts#INFORMATION_DOMAIN_TOOL_NAMES` (line 223), the set used to front-load discovery tools in `src/farmbench/providers/prompt.ts#visibleToolNames`. `availableToolsForState` (lines 1054–1088) imposes no `available` predicate, prerequisite or livestock gate on it, and `buy_sensor` is not a placeholder, so `providerVisibleTools` does not hide it. It is callable in every phase (`phase: '*'`).

## What is broken or missing

- **F1 (Medium): the always-visible status view has no sensor line.** `src/farmbench/engine/observe.ts#buildObservation` builds `infoView` at lines 4114–4221 from `state.extendedSystems?.infoNetwork`; it publishes `availableSubscriptions` with `enablingTool: 'subscribe'` (line 4151), `adviceSources`, `adviceReads` and a `noiseMultiplier` derived only from `subscriptionNoiseMultiplier` (line 4138). It never reads `infoNetwork.sensors` or `state.sensors`, never publishes a combined sensor multiplier, never names `buy_sensor`, and has no sensor NAV line. Live caller chain: `buildObservation` → session/prompt observation → agent status view. An agent that only reads its status view cannot tell that sensors exist or that one is owned.
- **F5 (Low): `get_sensors` over-promises.** Its description (lines 433–435) says "plus the current observation-noise multiplier by focus", but its returned `data` (lines 442–460) contains only `sensors`, `expired`, `catalogue`, `catalogAuthority` and `residualBySensorId` — no per-focus multiplier. The dedicated `get_sensors` read therefore does not deliver the orientation fact it advertises.

## How to fix

1. In `src/farmbench/engine/observe.ts#buildObservation` `infoView`, add `sensors: activeSensors(infoNetwork.sensors, current)`, a combined `sensorNoiseMultiplier(...)` beside the subscription multiplier, a per-field `moistureNoiseMultiplier(...)`, `sensorEnablingTool: 'buy_sensor'`, and a `sensors` NAV component line sourced from `reconcileNavBreakdown`.
2. Either add the promised per-focus multiplier map to `get_sensors` data (computed with `sensorNoiseMultiplier`/`scoutingSensorMultiplier` over `sensorKindsForFocus`) or correct its description at `src/farmbench/tools/registry/info-economy.ts` lines 433–435.

## Intent vs reality

`lat.md/information-programs.md` frames sensors as a priced fidelity market and `lat.md/providers.md#Fidelity and perturbation` says observability changes what the model sees, not canonical state. Catalog and enabling tool are present; the *passive* status projection is the missing half of that contract.
