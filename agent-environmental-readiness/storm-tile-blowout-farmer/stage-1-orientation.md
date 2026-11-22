# Stage 1 — Orientation

Before installing tile or reading storm risk, the agent needs to see tile condition, drainage capacity and sediment status. The read surface is split: a paginated telemetry tool exposes the raw drainage record, but the main compact observation, its alerts and all capacity/erosion math omit it. The agent can learn a blowout happened only from a generic notice, not from a capacity readout.

## What works

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:91,94`, order 1.5, phase `*`) returns per-field `drainage: field.drainage === undefined ? null : { ...field.drainage }` at `:173`. That raw record includes `tileInstalled`, `tile`, `tileCondition`, `tileBlowout`, `outletBlocked`, `outletControl`, `waterwayFraction`, `waterwayCondition` and `lastTileInspectionDay` (`src/farmbench/engine/tile-drainage.ts#FieldDrainage:26-47`). Its schema fallback exposes `field_id`/`field_ids`/`include_zones` (`src/farmbench/tools/input-schema-fallbacks.json` → `tools.get_field_status`). [[lat.md/tool-catalog#Observation and memory]]
- `manage_water_ops status` reports outlet control mode and set-day for fields with drainage (`src/farmbench/tools/registry/water-operations.ts:136-160`), and its outlet/block actions mutate real drainage state (`src/farmbench/engine/water-operations.ts:319-389`).
- Weather reads are live: `get_weather_forecast` returns `forecastWeatherWithConfidence` intervals including a `windMs` interval (`src/farmbench/engine/weather.ts#WeatherForecast:60-68`), `get_climate` exposes regime/history, and `weatherForRunDay` is the single source of truth agronomy itself uses (`weather.ts:956-971`). [[lat.md/weather#Forecasts]]
- A `TILE_BLOWOUT` notice written by the nightly tick (`agronomy.ts:602-615`) reaches the agent through the 100-item notices slice in the observation (`src/farmbench/engine/observe.ts:42,477,1006-1007,1232`), so *something* is visible after a blowout.
- Field reads show soil water/temperature and a genuinely simulated `trafficable` flag (`observe.ts:173-190,672-707`; `agronomy.ts:789-799,859`). [[lat.md/crops#Soil]]

## What is broken or missing for an AI agent

- **No drainage in the main observation.** `FieldObservation` (`observe.ts:173-190`) has only `id`, `acres`, `trafficable`, `soilWaterMm`, `soilTemperatureC`, `gddAccrued`, crop/tillage/compaction/nitrate/residue/amendment/intercrop fields. The `buildObservation` field map (`observe.ts:672-707`) mirrors that list — no `tileInstalled`, `tileBlowout`, `tileCondition`, `effectiveDrainageCoefficientMmPerDay` or sediment. An agent that only reads `get_observation` cannot orient on drainage at all. [[lat.md/tools#Observations]]
- **No drainage alert.** The `allAlerts` assembly (`observe.ts:936-973`) composes ~30 domain alert sources (wildlife, security, forage, water-ops, …) but nothing for tile blowout, waterway degradation or low capacity. The only signal is the unstructured notice, which can be pushed out of the 100-item window on a busy season.
- **Capacity is invisible even where it matters.** `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts:117-133`) is never published to any tool; the agent sees `tileCondition` only as raw state and cannot tell that a blown run has fallen from 12 to 1.08 mm/day.
- **Sediment status has no surface.** There is no `waterwaySedimentLossKgHa`, erosion or waterway-condition field in any observation, alert or telemetry view; `erosionLossKgHa` is written to field state (`agronomy.ts:830-837,870`) but not surfaced. [[lat.md/land-water#Drainage]]
- Orientation is gated on installing tile first: no starting field has a `drainage` record (`src/farmbench/engine/scenario.ts` has no drainage assignment; 40-acre base field at `:367`), so a fresh agent's `get_field_status` returns `drainage: null` everywhere until it pays $38,000 to install.

## How to fix

- Add `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct` and `erosionLossKgHa` to `FieldObservation` (`observe.ts:173-190`) and populate them in `buildObservation` (`:672-707`) from `effectiveDrainageCoefficientMmPerDay` and the field drainage seam.
- Add `drainageAlerts()` to `allAlerts` (`observe.ts:936-973`) that fires on `tileBlowout`, condition below a threshold or a pending/unactivated `repair_tile` order, with `enablingTool: 'activate_work_order'` (or a new `repair_tile` tool).
- Echo the computed capacity and sediment loss in the `TILE_BLOWOUT` notice data so an agent does not need to correlate a bare notice with a separate telemetry call.

## Evidence

Source-verified: `observability.ts:91-94,173`; `observe.ts:42,173-190,477,672-707,936-973,1006-1007,1232`; `tile-drainage.ts:26-47,117-133`; `weather.ts:60-68,956-971`; `water-operations.ts:319-389`; `registry/water-operations.ts:99-160`; `scenario.ts:367`; `input-schema-fallbacks.json` (`tools.get_field_status`). Runtime dispatcher probe unavailable (environment EIO), see folder README.
