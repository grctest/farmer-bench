# Stage 5 — Rainfed-only isolation

With irrigation explicitly excluded, does the drought effect stand on its own instead of being masked or rescued by a water tool? **Mostly yes on the "no rescue" side, but paradoxically no on the "stands on its own" side.** There is no water tool that silently rescues a field the agent never waters — yet the stage-weighted mechanic that would isolate drought sensitivity is itself irrigation-gated, so what remains is a flat legacy penalty. [[lat.md/land-water#Water rights]] [[lat.md/weather#Climate regimes]]

## What works

- No hidden rescue occurs. Soil water only increases through precipitation in `updateSoilWithFlux` (`soil.ts#updateSoilWithFlux:350-365`) and through explicit irrigation effects; the persona's no-irrigation choice means `(state.water?.irrigationEvents ?? [])` stays empty (`agronomy.ts:1130-1134`). A dry spell therefore lowers `soil.waterMm` and raises `soil.ts#waterStress:438-445` with nothing cancelling it.
- Drought events add a distinct, stronger exogenous shock (`precip = 0`, `et0 × 1.5` for 28 ticks: `agronomy.ts:695-696`, `events.json:5-12`) that is not dependent on any water tool.
- Irrigation is a separate, opt-in path. The water seam exists (`src/farmbench/engine/water-rights.ts`, tools in `src/farmbench/tools/registry/water.ts`), but it is never invoked by the rainfed strategy, so the drought effect is genuinely unmasked by it. [[lat.md/land-water#Water rights]]
- The drought *kill* gate is deliberately narrow: a failed stand requires an active drought event **plus** five consecutive days of `waterQuality < 0.15` **plus** the `emergence` stage at least 14 days after planting (`agronomy.ts:1072-1098`). Ordinary dry spells reduce yield rather than killing the stand — consistent with "cut rainfed yield," not wipe it out. [[lat.md/crops#Yield and harvest]]

## What is broken or missing for an AI agent

- **F-01 — isolation is achieved by excluding the *mechanism*, not just the rescue.** Because `etWaterQualityFactor` returns early when `!irrigated` (`agronomy.ts:107-114`), the only way to activate the stage-weighted Ky overlay is to irrigate. The persona cannot isolate a *stage-weighted* drought effect while excluding irrigation — the two are coupled in code. The drought effect that stands alone is the flat legacy one, not the documented Ky one.
- **F-03 — the agent cannot verify isolation.** With no ET/deficit/stress view (`observe.ts#FieldObservation:173-190`, `buildObservation:667-707`) and no recent-rain field, the agent cannot confirm that a yield drop came from drought rather than nitrogen, heat or pest factors, all of which are folded into the same `dailyQualityProduct` (`phenology.ts#dailyQualityProduct:341-379`). [[lat.md/tools#Observations]]
- **F-06 — no dryland-specific calibration.** Drought exposure rests on a 12%/7-day provisional event and an uncalibrated rain process (`gammaPrecipMm` unused). There is no dryland/rainfed regime that changes planting or stress behavior; `applyClimateRegime` (`weather.ts:615-650`) only mutates rain/ET multipliers. [[lat.md/weather#Climate regimes]]
- Planting cannot adapt to stored moisture: `populationFactor` is a seed-rate ratio (`registry-work-order-planting.ts:310`), so the "size the stand to the moisture you have" adaptation is unavailable.

## How to fix

- Decouple drought pricing from irrigation: remove the `irrigated` precondition (`agronomy.ts:107-108`) and model irrigation only as additional infiltrating water in `updateSoilWithFlux`, so a rainfed stand still receives stage-weighted drought while no water tool is required.
- Add a rainfed/dryland climate regime (or a scenario pack) that raises dry-spell frequency/length using calibrated `gammaPrecipMm`, and expose `rainMmLast48h` + `etDeficitMm` so the agent can attribute the loss.
- Add `targetPopulationPerAcre`/`soilWaterMm`-aware planting advice so a moisture-matched stand is an available adaptation even without irrigation.

## Evidence

Source-verified: `soil.ts:345-365,438-445`; `agronomy.ts:98-124,695-696,1072-1098,1124-1135`; `events.json:5-12`; `water-rights.ts` (water seam, opt-in); `observe.ts:173-190,667-707`; `phenology.ts:341-379`; `weather.ts:615-650`; `calibrated-weather.ts:143-181`; `registry-work-order-planting.ts:310`. Runtime seeded probe unavailable (environment EIO), see folder README.
