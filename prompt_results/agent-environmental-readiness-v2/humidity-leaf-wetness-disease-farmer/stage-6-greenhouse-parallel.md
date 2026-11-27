# Stage 6 — Greenhouse parallel

See [README.md](README.md). This stage asks whether greenhouse humidity drives a real disease factor for covered crops.

## What works

- `greenhouse-climate.ts#greenhouseDiseaseFactor` (`:109-121`) returns ≥1 above `MOLD_HUMIDITY_THRESHOLD`, scaled by humidity excess and reduced by beneficial releases. It is **live** in `fieldPestQuality` via `agronomy.ts:915-918` and divides quality, so under-cover humidity really lowers yield; `advanceGreenhouseNight` runs on owner-only farms through the shared night pass ([[lat.md/crops#Crops and soil#Greenhouse climate and IPM]]).
- `manage_greenhouse` status publishes `humidityPct` and `diseaseFactor` (`src/farmbench/tools/registry/greenhouse.ts:116-140`), and `greenhouseAlerts` reaches `buildObservation` (`observe.ts`).
- `setGreenhouseClimate` (`:87-106`) lets the agent choose `vent/heat/closed`, which indirectly moves humidity.

## What is broken / missing for an agent

1. **Humidity drift ignores outside weather.** `advanceGreenhouseNight` (`:165-168`) uses `clamp(40,98, humidityPct + (mode === 'vent' ? -6 : +5))` — a closed house always ramps to 98% in ~6 nights regardless of a humid or dry spell outside. A rainy, high-RH week is indistinguishable from a dry one under cover.
2. **No direct humidity control.** `setGreenhouseClimate(state, fieldId, mode, setpointC)` (`:87-106`) has no humidity parameter; the `targetHumidityPct` key exists in `input-schema-fallbacks.ts:99,578` but is not consumed. The agent can only pick a mode and wait for the deterministic ramp.
3. [[lat.md/crops#Crops and soil#Greenhouse climate and IPM]] now correctly states the factor reaches settlement, but the weather-coupling claim is absent — doc note is no longer stale on that point.

## How to fix

- Couple seam humidity to outside RH with a bounded infiltration term in `advanceGreenhouseNight` (e.g. `humidity += k × (outsideRH - humidity)` before the mode delta) so weather drives covered disease.
- Add `targetHumidityPct` to `setGreenhouseClimate` and the `manage_greenhouse` fallback handler; add a two-house divergence test (one vented, one closed under the same rainy spell).
