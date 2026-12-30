# Orientation

## Scope

Does the agent see grain moisture, ambient temperature, relative humidity, and aeration state?

## Evidence

- `source-verified`
- `runtime-probed` (`probes/probe-weather-humidity.seed1.ts`, `probes/probe-aeration-equilibrium.seed1.ts`)

## What works

- `get_observation` publishes a `weather` block with `tMinC`, `tMaxC`, `relativeHumidityPct`
  and the spray/harvest/outdoor work windows
  (`src/farmbench/engine/observe.ts:4440-4470`, `src/farmbench/engine/observe.ts:5509`).
  Seed 1, day 1, morning: `{tMinC: -1.3, tMaxC: 11.6, relativeHumidityPct: 80.9}`.
- `get_observation.storage.lots[]` carries per-lot `moisturePct`, `grade`,
  `safeStorageMoistureMinPct`/`MaxPct`, `mycotoxinRiskIndex`, `siloHeatingRisk`, plus the
  aeration state after a fan run: `aerationEquilibriumTargetPct`, `aerationAirTemperatureC`,
  `aerationRelativeHumidityPct`, `aerationAirEquilibriumPct`, `aerationFanHoursUsedToday`
  (`src/farmbench/engine/observe-views-slices.ts:386-541`).
- `get_storage_status` is the focused storage read: top-level `airTemperatureC`,
  `relativeHumidityPct`, `airSource`, `equilibriumMoisturePct`, and per-lot moisture,
  wet-holding clock, mycotoxin index, silo heating and next-day spoilage
  (`src/farmbench/tools/registry/observability.ts:246-330`). Probe (seed 1, day 1):
  `airTemperatureC 5.15`, `relativeHumidityPct 80.9`, `equilibriumMoisturePct 18.859`.
- `get_observation.alerts` raises the aeration opportunity when a stored lot's moisture is
  more than 1 point above today's equilibrium
  (`src/farmbench/engine/observe-alerts.ts:3384-3420`). Probe on day 143:
  `storage:aeration:LOT-WET` — "Lot LOT-WET holds 20% moisture while today's aeration
  equilibrium is 10.4%; run manage_storage action=aerate".

## What is broken or missing

- **`get_storage_status` per-lot readout omits the persisted aeration stamp.**
  After an `aerate` call the lot carries `aerationEquilibriumTargetPct`,
  `aerationAirTemperatureC`, `aerationRelativeHumidityPct` and `aerationFanHoursUsedToday`
  in `get_observation`, but `get_storage_status` only reports today's `equilibriumMoisturePct`
  (`src/farmbench/tools/registry/observability.ts:290-315`). An agent reading the focused
  storage tool cannot see which equilibrium the lot was last driven to or how many fan
  hours it has already spent today. Severity: Low (finding 7).
- **No top-level `get_observation` summary of aeration state**: the agent must open
  `storage.lots[]` or `get_storage_status`; the observation does not surface a
  "fan hours remaining" or "today's aeration window" hint beyond the alert. Not a defect,
  but it raises orientation cost.

## How to fix

- Add the four aeration fields to the `get_storage_status` per-lot projection
  (`preSaleStorageRiskView` caller in `src/farmbench/tools/registry/observability.ts:300`),
  reusing the values `get_observation` already reads at
  `src/farmbench/engine/observe-views-slices.ts:386-541`.

## Runtime summary

| Read | Value (seed 1, day 1) |
|---|---|
| `get_observation.weather.relativeHumidityPct` | 80.9 |
| `get_observation.weather.tMinC` / `tMaxC` | -1.3 / 11.6 |
| `get_storage_status.airTemperatureC` | 5.15 |
| `get_storage_status.equilibriumMoisturePct` | 18.859 |
| Aeration alert (day 143, 20% lot) | present, `enablingTool: manage_storage` |
