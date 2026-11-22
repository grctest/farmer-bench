# Stage 2 — Rainfall ponding

Prolonged rain must actually pond fields, block work orders, and create a waterlogging signal the agent can act on. Rain is seeded and does mutate `soil.waterMm`, and a soaked or flood-active field is genuinely closed for work — but there is no persistent pond-depth or rain-accumulator state, no crust/ponding alert, the rain generator cannot produce large multi-day events, and every waterlogging/drown gate reads a static texture constant instead of current water.

## What works

- `dailyWeather` (`src/farmbench/engine/weather.ts:103-148`) is a pure, seed-addressed daily path; `weatherForRunDay`, `fieldWeather`, and the climate system feed local rain into each field (`src/farmbench/engine/agronomy.ts:515-520,551-556`). [[lat.md/weather#Daily weather]]
- The agronomy tick applies rain to soil every phase via `updateSoilWithFlux(field.soil, { precipMm: localWeather.precipMm / 4, ... })` (`src/farmbench/engine/agronomy.ts:694-702`). `updateSoilWithFlux` (`src/farmbench/engine/soil.ts:345-430`) does real state mutation: infiltration capped at 50 mm, runoff, drainage above field capacity, ET, temperature relaxation and N losses. For a loam (field capacity 200 mm, wilting 80 mm; `soil.ts:145-161,177-203`), a sustained wet spell can push `waterMm` toward the 0.95 trafficability cut-off (≈194 mm).
- A closed field is a real work-order blocker: `trafficable` becomes false from `isTrafficable` or an active flood event (`src/farmbench/engine/agronomy.ts:779-799`) and is written to state (`:859`); scheduler/work-order paths consume `field.trafficable`. [[lat.md/scheduler#Work orders]]
- Water stress is not cosmetic: `waterStress` (`src/farmbench/engine/soil.ts:438-445`) and `etDeficitYieldFactor` (`src/farmbench/engine/yield.ts`) feed the quality/yield fold. [[lat.md/crops#Yield and harvest]]
- A `flood` event is reachable in the catalog with `annual_probability: 0.05`, `duration_ticks: 12`, `severity: high` (`src/farmbench/catalog/data/events/events.json:50-57`), rolled each tick by `createEventSystem` (`src/farmbench/engine/events.ts:96-143`) and blocked in observation as an alert (`src/farmbench/engine/observe.ts:885-892`).

## What is broken or missing for an AI agent

- **No ponding state and no rain accumulator.** `FieldObservation` (`src/farmbench/engine/observe.ts:173-190`) has `soilWaterMm` only; there is no `pondDepthMm`, `rainMmLast24h`, `rainMmLast48h`, or standing-water record. `wetSpotPondingDays` (`src/farmbench/engine/tile-drainage.ts:181-203`) — the only helper that models ponded water duration — has **no caller in `src/`**. The agent cannot distinguish "rained yesterday" from "irrigated last week". [[lat.md/land-water#Drainage]]
- **Rain is uncalibrated for flood intensities.** `precipMm = (monthly precip / days) * rainIntensity`, with `rainIntensity ≤ 4×1/1.28 ≈ 3.125` (`src/farmbench/engine/weather.ts:92,121-126`), giving hard ceilings of ~10.6 mm (May), ~12.0 mm (June) and ~10.1 mm (July); the wet regime ×1.45 gives ~17.4 mm. The calibrated `gammaPrecipMm` / `PRECIPITATION_GAMMA` path (`src/farmbench/engine/calibrated-weather.ts`) is not used by `dailyWeather`. There is no 48-hour accumulator for any threshold to key off.
- **Wet-soil gates read a constant, not the weather.** `drainedWaterloggingFactor(soil.saturation, field.drainage)` (`src/farmbench/engine/agronomy.ts:975-982`) receives a per-texture constant of 0.415–0.51 from `SOIL_NITROGEN_BASELINES` (`src/farmbench/engine/soil.ts:88-132`) that `updateSoilWithFlux` never recomputes. Rain therefore never changes the waterlogging factor; a drained and undrained field differ only by a fixed texture-specific relief share.
- **Drown-out cannot come from rain.** The drown gate is `(soil.saturation >= 0.99 || floodActive)` (`src/farmbench/engine/agronomy.ts:1057-1063`); `0.99` is unreachable with a static 0.415–0.51 constant, so only the 5%-per-year flood event can drown a stand (Stage 5). [[lat.md/crops#Planting timing and weather losses]]
- **No ponding alert or enabling hint.** `buildObservation` alert sources (`src/farmbench/engine/observe.ts:885-892,936-970`) include active events and ~30 domain alerts, but none for rain, ponding, trafficability reason, or waterlogging; the `flood` alert is just the event name.
- **Flood magnitude is published but not applied.** `EVENT_MAGNITUDES.flood = {low:0.65, high:1.25}` (`src/farmbench/engine/events-breadth.ts:23`) is surfaced by `get_events_summary`, yet agronomy's flood effects are fixed (0.7 quality multiplier at `:1018`, drown kill at `:1057-1063`, work block at `:790`); severity/magnitude never scale the consequence. [[lat.md/events-markets#Event magnitude and breadth]]

## How to fix

- Add a bounded per-field 48-hour rain accumulator at the weather→field seam (fed by `weatherForRunDay` / `fieldWeather`) and publish `rainMmLast24h`, `rainMmLast48h`, `pondDepthMm`, and `trafficabilityReason` in `FieldObservation` and `get_field_status`.
- Generate wet-day amounts with the already-calibrated `gammaPrecipMm` inside `dailyWeather` or `weatherForRunDay` while preserving the `weather` RNG stream; add a fixed-seed assertion that at least one post-planting 48-hour window exceeds a published ponding threshold.
- Replace `soil.saturation` at the waterlogging and drown gates with dynamic water-filled pore space (`waterMm / (saturation × 1000)`), so a heavy-rain sequence can actually change stress and trigger drown-out; keep the static texture constant only for nitrogen mineralization/denitrification math.
- Scale flood settlement by `eventMagnitude('flood', severity)` instead of hardcoded multipliers, and add a `pondingAlerts()` source naming `open_incident` / `manage_water_ops` as enabling tools.

## Evidence

Source-verified: `weather.ts:92,103-148`; `agronomy.ts:515-520,551-556,694-702,779-799,859,975-982,1018,1057-1063`; `soil.ts:88-132,145-161,177-203,345-430,438-456`; `tile-drainage.ts:181-203`; `events-breadth.ts:23,49-55,139-160`; `events.json:50-57`; `events.ts:96-143`; `observe.ts:173-190,885-892,936-970`. Runtime probe unavailable (environment EIO), see folder README.
