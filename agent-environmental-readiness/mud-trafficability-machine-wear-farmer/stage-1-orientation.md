# Stage 1 — Orientation

The agent must see soil moisture, frozen state, and trafficability on its fields, and the condition/fuel state of its machines, before deciding whether to work. The read surface exists and is honest about *numbers*, but it exposes a bare `trafficable` boolean with no reason, no explicit frozen flag, and no mud/wear signal.

## What works

- `get_field_status` is registered in the `observe` domain (`src/farmbench/tools/registry/observability.ts:91-221`, name at `:94`) and is phase-agnostic (`phase: '*'`, `:97`). It returns per field: `trafficable` (`:161`), `soilWaterMm` (`:162`), `soilTempC` (`:163`), plus texture, organic matter, N/P/K/pH, drainage, REI, tillage, GDD and crop stage (`:164-206`). An agent can compute "wet and cold" from these numbers.
- The main observation carries the same facts: `FieldObservation` declares `trafficable`, `soilWaterMm`, `soilTemperatureC` (`src/farmbench/engine/observe.ts:173-190`) and `buildObservation` populates them from `field.soil` (`:672-685`). [[lat.md/tools#Observations]]
- `get_machinery_status` is registered (`src/farmbench/tools/registry/machinery.ts:144-221`, name at `:148`) and returns `condition`, `engineHours`, `outOfService`, `grounded`, `hoursUntilService`, `fuelTankL`, `fuelCapacityL`, `winterDiesel`, `calibrationDays` (`:190-216`). Machine health and fuel reserves are visible.
- Supporting reads exist: `get_fields` (`registry/observe.ts:278`), `get_soil_report`/`get_soil_status` (`registry/observe.ts:758`; `registry/observability.ts:1219-1231`), `get_weather_forecast` (`registry/observe.ts:412`), `get_work_orders` (`:362`), and `get_climate`. [[lat.md/tool-catalog#Observation and memory]]
- Fallback schemas are usable: `get_field_status` carries `fieldId`/`field_ids`/`cursor`/`include_zones`, and `get_machinery_status` carries `action`/`machine_id` (`src/farmbench/tools/input-schema-fallbacks.json`). [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **No trafficability reason is surfaced (F-03).** `soilTrafficabilityReason` (`src/farmbench/engine/soil.ts:322-326`) returns `'saturated' | 'frozen' | 'trafficable'` but has **no production caller**; it is only re-exported as the alias `trafficabilityReason` (`:342`) and through public barrels. Neither `get_field_status`, `FieldObservation`, nor any alert reports the reason. An agent seeing `trafficable:false` cannot tell whether to wait for dry-down or for a thaw.
- **Threshold mismatch.** `soilTrafficabilityReason` calls a field `frozen` only at `temperatureC <= 0` (`:324`), while the live `isTrafficable` blocks at `temperatureC < 2` (`:449`). A field at 1 °C is blocked but would be described as merely "trafficable" by the reason helper if wired as-is.
- **No explicit frozen-state flag.** `get_field_status` exposes `soilTempC` as a number only; there is no `frozen`/`soilFrozen` boolean to branch on. [[lat.md/crops#Soil]]
- **No mud/weather-work readout on machines.** `get_machinery_status` reports condition and hours but no "hours worked on wet/frozen ground", no mud-derived wear delta, and no weather term. An agent cannot audit whether muddy work accelerated wear.
- **No trafficability alert in `buildObservation`.** The alert assembly includes `workWindowAlerts(state)` (`observe.ts:157`, `:961`) but that helper emits only smoke/lightning alerts (`work-windows.ts:141-172`). There is no `trafficability`/`FIELD_NOT_TRAFFICABLE` alert source in `observe.ts`.
- **Trafficability is a stale nightly snapshot.** `field.trafficable` is recomputed only in the agronomy night pass (`agronomy.ts:789-799`, `:859`); intra-day rain or frost is not reflected until the next night's write-back.

## How to fix

- Call `soilTrafficabilityReason` from `get_field_status` and `buildObservation`, add `trafficabilityReason: 'saturated' | 'frozen' | 'trafficable'` to `FieldObservation` (`observe.ts:173-190`), and align the frozen threshold with `isTrafficable` (`temperatureC < 2`). Add a `trafficability` alert with `enablingTool:'manage_work_windows'` when a field flips to unfit. [[lat.md/tools#Observations]]
- Add a `frozen` boolean (or `soilFrozen`) derived from `temperatureC < 2` and a `mudWorkHours`/`weatherWearDelta` field to the machine status payload once F-01 lands, so wear attribution is auditable.
- Recompute `field.trafficable` at the point of use (order creation and scheduler dispatch) from live `field.soil`, not solely from the nightly snapshot, or expose a `get_trafficability(fieldId)` read that calls `isTrafficable` directly.

## Evidence

Source-verified: `observability.ts:91-221`; `registry/observe.ts:278,362,412,758`; `registry/machinery.ts:144-221`; `observe.ts:157,173-190,672-685,961`; `soil.ts:89-132,322-326,342,448-456`; `agronomy.ts:789-799,859`; `work-windows.ts:141-172`; `input-schema-fallbacks.json`. No dispatcher probe (environment EIO / no `bun`), see folder README.
