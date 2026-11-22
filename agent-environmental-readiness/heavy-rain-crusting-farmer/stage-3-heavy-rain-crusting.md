# Stage 3 — Heavy-rain crusting

The pivotal question: does a post-planting heavy-rain day actually apply emergence loss and reduce the emerged stand? **No.** The calibrated crusting helpers exist and are unit-tested, but no running system calls them, the rain generator rarely produces crusting-intensity rain, and every wet-soil gate that could stand in for them keys off a static constant that can never cross its threshold. This stage is the central break in the loop.

## What works

- Rain is simulated and settles into soil. `dailyWeather(seed, day)` (`src/farmbench/engine/weather.ts#dailyWeather:103-148`) produces a daily `precipMm`, and `updateSoilWithFlux` (`src/farmbench/engine/soil.ts#updateSoilWithFlux:345-430`) applies infiltration (capped at 50 mm), runoff above that cap, drainage above field capacity, and ET, returning a `waterFlux` record. The wet climate regime multiplies precipitation by 1.45 (`weather.ts:624-628`). [[lat.md/weather#Daily weather]] [[lat.md/crops#Soil]]
- Post-rain field access is genuinely blocked: the agronomy tick recomputes `trafficable` from `isTrafficable` and writes it to field state (`agronomy.ts:789-802,859`), and `get_field_status` exposes it ([[lat.md/land-water#Drainage]]).
- There are stand-kill gates in the agronomy tick — frost, drown, hail, drought-after-14-days, and flowering heat (`agronomy.ts:1023-1111`) — but they are different mechanics and none is a crusting/emergence-loss gate.
- The *only* production code containing the word "crust" is the `roll` work-order penalty: rolling wet ground applies a 0.97 yield-potential debit (`src/farmbench/engine/crop-operations.ts:1125-1185`, `crustPenalty = inWindow && tooWet` at `:1154`). It is unreachable in practice (see below), is a single 3% hit, and is not tied to rainfall after planting.

## What is broken or missing for an AI agent

- **F-01 — the calibrated crust tech tree is dead.** `crustingEmergenceLossFraction` (`timing-curves.ts:358-385`), `crustingStandFactor` (`:192-204`), and `CRUSTING_EMERGENCE` (`:348-355`, >25 mm/48 h on `loam`/`clay_loam`, 20–35% emergence loss by 75 mm) have **no production callers**. Caller traces: the only imports outside `timing-curves.ts` are `tests/unit/engine/calibrated-agronomy.test.ts:14,67-75`. `createAgronomySystem` (`src/farmbench/engine/agronomy.ts#createAgronomySystem`) never imports or calls any of them; its `physicalQuality` chain (`:1000-1022`) has no crust term, and its kill-gate chain (`:1023-1111`) has no crust branch. A heavy-rain day therefore produces **no emergence loss, no stand reduction, and not even a notice**. [[lat.md/crops#Planting timing and weather losses]]
- **F-03 — the rain generator cannot produce crusting-intensity events.** `dailyWeather` computes `precipMm = (monthlyNormal.precip / daysInMonth) * rainIntensity`, with `rainIntensity = 4*(0.6+0.4*u2)/1.28` when wet (`weather.ts:121-126`, `RAIN_INTENSITY_MEAN = 1.28` at `:92`). The wet-day multiplier is at most `4/1.28 ≈ 3.125`, giving a hard daily ceiling of about 8.3 mm in April, 10.6 mm in May, and 12.0 mm in June (`MONTHLY_NORMALS` at `:72-89`); even the wet regime's ×1.45 caps a single day near 17.4 mm. A 25 mm/48 h threshold is therefore at the extreme tail at best. Meanwhile the calibrated Gamma wet-day generator `gammaPrecipMm` / `PRECIPITATION_GAMMA` (`src/farmbench/engine/calibrated-weather.ts:143-181`) has no production caller — only `tests/unit/engine/calibrated-weather.test.ts:15,89-95`. [[lat.md/weather#Daily weather]]
- **F-04 — all wet-soil gates are dead on arrival.** `SOIL_NITROGEN_BASELINES` fixes `saturation` at 0.415 (sand) through 0.51 (clay) (`soil.ts:88-130`), and `createSoil` copies it once (`:177-203`); `updateSoilWithFlux` never recomputes it. Consequently:
  - roll `tooWet = field.soil.saturation > 0.85` (`crop-operations.ts:1134`) is always false, so `crustPenalty` (`:1154`) never fires;
  - `downForceEstablishmentFactor` wet branches (`crop-interventions.ts:92-94`) never fire;
  - the drown-out kill gate `cropNutrients.soil.saturation >= 0.99` (`agronomy.ts:1061`) never fires without a flood event.
- **No 48-hour accumulator or per-field crust record exists.** No field seam stores rain since planting or a crust state; `buildObservation` has no crust/emergence alert ([[lat.md/tools#Observations]]). [[lat.md/state-seams#Field and records]]

## How to fix

1. Add a bounded per-field rain history (last 48 h) and `emergedPlantsPerAcre` to the field/crop-stand seam; feed it from `weatherForRunDay` (`weather.ts:954-969`) inside the agronomy tick.
2. Call `crustingEmergenceLossFraction(rainMmWithin48h, field.soil.texture)` in `createAgronomySystem` for stands in `planted`/`emergence`, multiply stand emergence/population by the returned `1 − loss`, and record a `crust` death/quality cause; also retire or route `crustingStandFactor` so there is one live curve.
3. Switch the wet gates from static `soil.saturation` to dynamic water-filled pore space (`waterMm / (saturation*1000)`).
4. Use `gammaPrecipMm` for wet-day amounts (or retune the monthly-normal intensity) so fixed seeds actually produce ≥25 mm/48 h events in the planting window; add a seeded test asserting crust-triggering rain and a resulting stand reduction.

## Evidence

Source-verified caller traces across `src/` and `tests/`; `timing-curves.ts:192-204,344-385`; `agronomy.ts:1000-1111`; `weather.ts:72-92,103-148,624-628,954-969`; `calibrated-weather.ts:143-181`; `soil.ts:88-130,177-203,345-430`; `crop-operations.ts:1125-1185`; `crop-interventions.ts:85-96`. Runtime seeded probe unavailable (environment EIO), see folder README.
