# Stage 1 — Orientation

Before planting or arming, the agent needs to see frost-tender crops, crop stage, and forecast night lows. The read surface is healthy for weather and fields, but the frost-specific state the persona acts on — gates, arming, buffer, capacity, and risk flags — is largely absent from the compact observation and from `get_field_status`.

## What works

- `get_weather_forecast` is registered (`src/farmbench/tools/registry/observe.ts:412`) and returns multi-day `forecastWeatherWithConfidence` intervals for `tMinC`/`tMaxC` with p10/p50/p90 confidence bands and sensor-driven narrowing (`observe.ts:440-475`; [[lat.md/weather#Forecasts]]). The fallback schema exposes `days` and `field_id` (`src/farmbench/tools/input-schema-fallbacks.json`, tool `get_weather_forecast`). An agent can therefore read forecast night lows before damage occurs.
- `get_climate` is a live read-only tool (`src/farmbench/tools/registry/advanced-systems.ts`, `advancedSystemsToolEntries`; [[lat.md/weather#Climate regimes]]) returning the active regime, bounded history and catalog definition; the wet regime multiplies regional precipitation by 1.45 (`src/farmbench/engine/weather.ts:624-628`).
- `get_field_status` (`src/farmbench/tools/registry/observability.ts:94,150-185`) exposes `fieldId`, `acres`, `trafficable`, `soilWaterMm`, `soilTempC`, `gddAccrued`, and crop `id`/`stage`, with `drainage` and `cropQuality` when present. `FieldObservation` at `src/farmbench/engine/observe.ts:173-190` mirrors most of this for the compact observation. [[lat.md/tool-catalog#Observation and memory]]
- `get_observation` publishes work orders, deadlines, notices and alerts via `buildObservation` (`src/farmbench/engine/observe.ts:667`); `waterOpsAlerts` is wired into its alert list at `observe.ts:963`, so an **overdue** frost arm surfaces as a high-severity event (`src/farmbench/engine/water-operations.ts:407-432`).
- `manage_water_ops status` is the one place arming state is directly readable: it returns the full `frostArms` array plus trough checks and pivots (`src/farmbench/tools/registry/water-operations.ts:136-162`).
- `get_action_capacity` reports real scheduler slots (`observe.ts:1111-1119`; [[lat.md/scheduler#Crew capacity caveat]]).

## What is broken or missing for an AI agent

- **No frost view in the compact observation.** `FieldObservation` (`observe.ts:173-190`) has no `frostRiskFlag`, no `protectedBufferC`, no `frostGuardSurvivalFactor`, no `frostArmed`, and no `frostForecastMinC`. `get_field_status` (`observability.ts:158-185`) likewise omits `protectedStructure` and guard fields. The agent sees crop stage and soil state but cannot tell that a frost gate binds, that protection is armed, or that a buffer exists.
- **No pre-night frost alert.** `buildObservation`'s alert assembly (`observe.ts:885-963`) draws events, work orders, delegation, zone, wildlife, work-window and water-ops sources, but `waterOpsAlerts` only fires for arms that are already **due** (`water-operations.ts:421-432`). A forecast cold night with no arm produces no alert, so a text-only agent gets no prompt to act.
- **`frostRiskFlag` is a dead signal.** Both planting (`registry-work-order-planting.ts:772`) and harvest (`registry-work-order-harvest.ts:262`) write `field.frostRiskFlag = true`, but the only other references are its declaration (`field-state.ts:152`) and a boolean type check (`invariants-foundation.ts:118-119`). No tool or alert reads it; the agent cannot see it.
- **The buffer is invisible where decisions are made.** `frostBufferC(field)` (`src/farmbench/engine/protected-cultivation.ts:92-96`) is reported only inside a `FROST_RISK` rejection (`registry-work-order-planting.ts:736-738`), not in a standing field read. The `protected` observation block (`observe.ts:1174-1205`) lists installed structures but not their frost degrees.

## How to fix

- Add `frostRiskFlag`, `protectedBufferC`, `frostArmed`, `frostGuardSurvivalFactor`, and `frostForecastMinC` to `FieldObservation` (`observe.ts:173-190`) and to the `get_field_status` projection (`observability.ts:158-185`), populated from `frostBufferC`, `waterOpsFor(state).frostArms`, and the forecast.
- Add a `frostAlerts()` source to `buildObservation` (`observe.ts:885-963`) that fires when a forecast night low is at/below a tender crop's hardiness threshold and no arm is booked, with `enablingTool: 'manage_water_ops'` and an `action:'frost'` hint.
- Make `frostRiskFlag` readable and actionable (or delete it); surface `soilTrafficabilityReason`-style explanations for why a frost gate blocked a plant/harvest.

## Evidence

Source-verified: `observe.ts:173-190,667,885-963,1111-1119,1174-1205`; `observability.ts:94,150-185`; `registry/observe.ts:412,440-475`; `registry/water-operations.ts:136-162`; `water-operations.ts:407-432`; `protected-cultivation.ts:92-96`; `registry-work-order-planting.ts:736-738,772`; `registry-work-order-harvest.ts:262`; `field-state.ts:152`; `invariants-foundation.ts:118-119`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
