# Stage 6 — Greenhouse parallel

This is the one branch where humidity genuinely drives disease pressure and settles into crop quality. The seam is live and observable, but the humidity trajectory is mode-driven rather than weather-driven, so the persona's "outside humidity under cover" edge is only weakly represented.

## What works

- `enableGreenhouseClimate` requires a `protectedStructure` and writes a real climate seam (`humidityPct: 70`, mode `closed`, energy defaults) (`src/farmbench/engine/greenhouse-climate.ts:56-84`). `setGreenhouseClimate` mutates vent/heat/closed and setpoint (`:86-106`). [[lat.md/crops#Crops and soil#Greenhouse climate and IPM]]
- `greenhouseDiseaseFactor` (`greenhouse-climate.ts:108-121`) is a real multiplier: at `humidityPct > MOLD_HUMIDITY_THRESHOLD = 78` it returns `1 + min(1,(RH−78)/20) − biological`, where biological suppression comes from beneficial releases. It is wired into production crop quality: the agronomy tick passes `greenhouseDiseaseFactor(field.greenhouseClimate)` into `fieldPestQuality`'s `diseaseFactor` (`agronomy.ts:954-956`), and `withDisease` divides quality by it (`agronomy.ts:372-373`). Higher under-cover humidity therefore lowers `cumulativeQuality` and realized yield/harvest value. This directly contradicts the blanket "does not yet reach crop settlement" note in [[lat.md/crops#Crops and soil#Greenhouse climate and IPM]] — that part of the doc note is stale.
- `advanceGreenhouseNight` posts mode-scaled energy to utilities/cash and drifts humidity (`greenhouse-climate.ts:146-191`). The nightly call is active on owner-only farms: `runNightDomainPasses` invokes it (`labor-system.ts:554`) through the `state.labour === undefined` branch (`:588-598`), so the *other* half of the doc note (owner-only gap) is also stale in current source.
- `manage_greenhouse` exposes `enable`, `climate`, `scout`, `beneficials`, and `status` (`tools/registry/greenhouse.ts:28-150`); `status` reports `humidityPct`, `degreeHours`, `stickyCount`, `beneficialReleases`, and the computed `diseaseFactor` (`:116-140`). `greenhouseAlerts` publishes a medium-severity "High humidity under cover" alert into `buildObservation` (`greenhouse-climate.ts:255-277`; `observe.ts:962`). The action is reachable and perceivable. [[lat.md/tool-catalog#Tool catalog#Crop and animal expansion]]
- `scoutGreenhouse` produces paid, noisy sticky-card counts rather than hidden pressure (`greenhouse-climate.ts:193+`), so the agent must interpret an imperfect signal.

## What is broken or missing for an AI agent

- **Humidity drift ignores outside humidity.** `advanceGreenhouseNight` reads only outside *temperature* (`greenhouse-climate.ts:157-164`); humidity is `clamp(40, 98, climate.humidityPct + (mode === 'vent' ? -6 : 5))` (`:165-168`). Starting at 70, a closed/heat house crosses the 78 disease threshold after two nights and ramps to 98 regardless of the outdoor RH the daily generator works so hard to compute. There is no infiltration/coupling term linking `weather.relativeHumidityPct` to the seam, so "humidity under cover" is a mode ramp, not a weather signal.
- **No tool to set or target humidity directly.** `setGreenhouseClimate` only accepts mode and temperature setpoint (`greenhouse-climate.ts:87-106`); the agent can only choose vent (−6/night) vs closed/heat (+5/night). Humidity management is indirect and coarse.
- **Beneficial suppression is a flat per-release term.** `greenhouseDiseaseFactor` subtracts `min(0.5, releases * 0.15)` (`greenhouse-climate.ts:114`), with no decay or efficacy window inside this helper (expiry lives in `beneficialFieldFactor`), so repeated releases can cap out the disease factor cheaply.
- **Coverage prerequisites are capital-gated.** `enableGreenhouseClimate` returns `PREREQUISITE` without a `protectedStructure` (`greenhouse-climate.ts:64-66`), so this branch requires first buying a greenhouse through `crop-animal-expansion.ts` — outside the persona's narrow disease-weather focus but a real reachability cost.
- **Schema fallback is thin.** `manage_greenhouse` fallback keys are only `action, fieldId, field_id, mode, setpointC` (`input-schema-fallbacks.json`); the handler also reads `beneficialId`/`beneficial` for `action=beneficials` (`greenhouse.ts:92-115`) but that key is not in the per-tool fallback list. A native tool caller may need the generic merge to pass it. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]

## How to fix

- Couple greenhouse humidity to outside RH in `advanceGreenhouseNight` (`greenhouse-climate.ts:157-168`): add a ventilation/infiltration term `k*(outsideRH − climate.humidityPct)` before the mode offset, so a humid rainy spell actually raises under-cover disease pressure and a dry ventilated house lowers it.
- Add `targetHumidityPct` to `setGreenhouseClimate` (`:87-106`) and to the `manage_greenhouse climate` fallback keys, giving the agent a direct dehumidification lever with an energy cost.
- Add a regression test that two greenhouses with identical mode but different outside RH diverge in `greenhouseDiseaseFactor` over a seeded season.
- Update the stale "Current gap" text in [[lat.md/crops#Crops and soil#Greenhouse climate and IPM]] to reflect that the night pass now runs on owner-only farms and the disease factor reaches settlement.

## Evidence

Source-verified: `greenhouse-climate.ts:56-121,146-191,193+,255-277`; `agronomy.ts:372-373,954-956`; `labor-system.ts:537-559,588-598`; `tools/registry/greenhouse.ts:28-150`; `observe.ts:962`; `input-schema-fallbacks.json`. Runtime probe unavailable (environment EIO); see folder README.
