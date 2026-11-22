# Stage 1 — Drainage and trafficability orientation

Before reacting to a wet year, the agent needs to see soil water, field access, tile capacity and the weather outlook. The primitive reads work and `trafficable` is genuinely simulated, but the drainage half of the orientation is hollow: the canonical field has no drainage record, there is no tool to install one, and neither `buildObservation` nor the rain/trafficability reasons expose what caused a field to close. Flood alerts are generic messages with no enabling tool.

## What works

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:91-124`, row assembly `:158-183`) returns `fieldId`, `acres`, `trafficable`, `soilWaterMm`, `soilTempC`, a `soil` block, `soilClass`, `gddAccrued`, crop `id`/`stage`, and `drainage: field.drainage === undefined ? null : {...field.drainage}` (`:173`). If tile existed, tile system, condition, blowout and outlet state would be visible here. [[lat.md/tool-catalog#Observation and memory]]
- `get_observation` / `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:667-707`) publishes one `FieldObservation` per field with `trafficable`, `soilWaterMm`, `soilTemperatureC`, `gddAccrued`, crop stage, tillage, compaction, nitrate, residue, amendment count and intercrop companion. The shape is at `src/farmbench/engine/observe.ts:173-190`. [[lat.md/tools#Observations]]
- `field.trafficable` is a **simulated, written-back value**, not a static flag: the agronomy tick recomputes it as `!floodActive && (isTrafficable(soil) || tileReopensField(...))` (`src/farmbench/engine/agronomy.ts:779-799`) and stores it at `:859`. `isTrafficable` (`src/farmbench/engine/soil.ts:448-456`) returns false below 2 °C or when `(waterMm−wilting)/(fieldCapacity−wilting) ≥ 0.95`, so a soaked field really does block field work. [[lat.md/land-water#Drainage]]
- `get_weather_forecast` (registered in `src/farmbench/tools/registry/observe.ts`) returns multi-day point values with p10/p50/p90 confidence bands including precipitation (`src/farmbench/engine/weather.ts#forecastWeatherWithConfidence`), and `get_climate` is a live read (`src/farmbench/tools/registry/advanced-systems.ts:1617`) reporting the active regime; the wet regime multiplies precipitation by 1.45. [[lat.md/weather#Forecasts]] [[lat.md/weather#Climate regimes]]
- Event read tools surface flood facts: `get_events` / `get_events_summary` (`src/farmbench/tools/registry/events.ts:18-91`) call `summarizeEventBreadth` (`src/farmbench/engine/events-breadth.ts:139-160`) and expose stage plus the `flood` magnitude band (0.65–1.25, midpoint 0.95).
- Active incidents reach the observation: `incidentAlerts(state)` is in the `allAlerts` assembly (`src/farmbench/engine/observe.ts:936-970`, specifically `:943`), so an open `flood` incident appears as a high-severity alert.

## What is broken or missing for an AI agent

- **Drainage is permanently absent.** The canonical opening field is built without a `drainage` key (`src/farmbench/engine/scenario.ts:364-374`), so `get_field_status` always returns `drainage: null`. The agent can never see tile capacity, condition, or pond depth at orientation because there is no way to acquire tile (see Stage 3 / F-01). [[lat.md/state-seams#Field and records]]
- **No tile/flood view in the main observation.** `FieldObservation` (`src/farmbench/engine/observe.ts:173-190`) and its projection (`:667-707`) carry no `drainage`, `pondDepthMm`, `rainMmLast24h/48h`, `trafficabilityReason`, or tile-condition fields; the `flood` alert built from `activeEvents` (`:885-892`) is only `message: event.name`. The agent sees *that* work is blocked, not *why* or for how long.
- **The trafficability reason is dead and inconsistent.** `soilTrafficabilityReason` (`src/farmbench/engine/soil.ts:322-326`) tests `waterMm >= fieldCapacityMm * 0.95`, while `isTrafficable` (`:448-456`) tests `(waterMm − wilting)/(fieldCapacity − wilting) ≥ 0.95`; the two disagree, and the reason helper has no production caller (only the alias `trafficabilityReason` at `:342`).
- **No enabling tool on the flood alert.** Active-event alerts (`:885-892`) and `incidentAlerts` (`src/farmbench/engine/emergency-response.ts:308-325`) carry no `enablingTool`, so the agent is not told that `open_incident` exists or that `manage_water_ops` could change an outlet.
- **Dead enabling hint at the water seam.** `setDrainageOutlet` / `setDrainageBlocked` return `NOT_FOUND` with `enablingTool: 'install_tile'` (`src/farmbench/engine/water-operations.ts:326-336,366-376`), but no such tool is registered (F-01). Following the hint is a dead end.

## How to fix

- Add `drainage` (or a compact `tileInstalled`, `tileConditionMm`, `outletControl`, `blowout` summary), `pondDepthMm`, `rainMmLast24h`, `rainMmLast48h`, and `trafficabilityReason` to `FieldObservation` (`src/farmbench/engine/observe.ts:173-190`) and populate them in the projection (`:667-707`) from a bounded field rain accumulator fed by `weatherForRunDay`.
- Return `soilTrafficabilityReason(field.soil)` from `get_field_status` (`src/farmbench/tools/registry/observability.ts:158-183`) and reconcile its threshold with `isTrafficable` (`src/farmbench/engine/soil.ts:322-326` vs `:448-456`) so the boolean and the reason agree.
- Attach `enablingTool: 'open_incident'` to active flood-event alerts and incident alerts, and `enablingTool: 'install_tile'` only once a real install tool exists (F-01), otherwise remove the ghost hint.
- Surface `deadlineDays` and playbook step ids in `get_incident_status` (Stage 4 / F-05) so orientation can plan the response window.

## Evidence

Source-verified: `observability.ts:91-124,158-183`; `observe.ts:173-190,667-707,885-892,936-970`; `agronomy.ts:779-799,859`; `soil.ts:322-326,342,448-456`; `scenario.ts:364-374`; `water-operations.ts:326-336,366-376`; `events.ts` tool registry `:18-91`; `advanced-systems.ts:1617`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
