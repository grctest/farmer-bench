# Stage 2 — Weather-driven mineralization

The question: do warm, wet days release N into the plant-available pool, and can the agent see it? **Partly yes.** The mineralization curve is live and genuinely mutates the nitrate/ammonium pools each phase, but the computed flux is thrown away, no tool exposes it, and a second, uncalibrated organic-matter credit duplicates the same physics in a different module.

## What works

- `dailyNitrogenMineralizationKgHa` (`src/farmbench/engine/soil.ts:614-662`) implements a real temperature × water response: `temperatureFactor = min(2.5, 2 ** ((T − 20)/10))` (`:657-660`), a water factor that ramps from wilting point to field capacity and falls toward saturation (`:647-656`), and a default `ratePerDay = 0.005` (`:627`). It returns 0 at or below 0 °C or when the active pool is empty (`:645`). [[lat.md/crops#Soil]]
- It is wired into the running season: `updateSoilWithFlux` (`soil.ts:345-430`) calls it at `:379-386` using the post-drain `waterMm / 1000` and the phase-smoothed `temperatureC` (`:366-370`, `temperatureC = soil.temperatureC + (airTempC − soil.temperatureC) * 0.3`).
- The mineralized N is a **real state mutation**, not a notice: `updateSoilWithFlux` builds `nutrientFlux.losses.nitrogenKgHa = denitrification + leaching` (`:401-407`), applies it via `applyNutrientFlux` (`:408-411`), and moves the mineralized amount from `activeOrganicNitrogenKgHa` into `ammoniumNitrogenKgHa` while raising total `nitrogenKgHa` (`:413-419`). The agronomy tick writes the resulting soil back to the field (`src/farmbench/engine/agronomy.ts:703,858`). [[lat.md/simulation#Tick ordering]]
- Warm days genuinely warm the soil over successive phases, so a warm spell raises the Q10 factor; initial soil temperature is 10 °C (`soil.ts:192`), giving a ~0.5 factor before warming.

## What is broken or missing for an AI agent

- **The flux is computed and discarded.** `SoilUpdateResult.nitrogenProcessFlux.mineralizationKgHa` (`soil.ts:72-76,424-428`) is returned by `updateSoilWithFlux`, but the only production caller reads `soilWeatherFlux.soil` and ignores `waterFlux`, `nutrientFlux`, and `nitrogenProcessFlux` (`agronomy.ts:694-703`). No tool, state field, notice, or alert carries the mineralization amount; a byte-level scan across all readable `src/farmbench/**/*.ts` found `nitrogenProcessFlux` only in `soil.ts`. The agent cannot attribute a pool change to a warm wet day. [[lat.md/tools#Observations]]
- **A second, duplicate mineralization path is uncalibrated.** `applyCropNutrientUptake` independently adds `max(0, soil.organicMatterPct − 3) * 0.125` kg/ha/day, quartered per tick (`src/farmbench/engine/crop-nutrients.ts:214-219`), to the N available for uptake. With the default 3% organic matter (`soil.ts:188`) this is zero on a fresh field, but any compost/residue-driven OM increase creates a second N source that never draws down `activeOrganicNitrogenKgHa` and is invisible to the soil-process curve.
- **Calibration is provisional and thin.** The mineralization band `soil-nitrogen-process` checks the curve at 20 °C with `confidence: 'low'` (`src/farmbench/validity/calibration.ts:396-405`); no band ties the two mineralization paths together or validates a full-season cumulative release against a measured pool. [[lat.md/validity#Calibration and performance]]
- **No enabling tool.** There is no `get_nitrogen_status` / mineralization readout; `get_field_status` publishes total N (`observability.ts:167`) but no release rate or cumulative mineralized-N total.

## How to fix

- Persist `mineralizationKgHa` (and the other two process fluxes) on the field seam, or return them from `get_field_status`; aggregate them into a per-season `nitrogenProcessTotals` record that the agent can read before and after each application.
- Retire one of the two mineralization paths: either fold the OM-based credit into `dailyNitrogenMineralizationKgHa` by deriving `activeOrganicNitrogenKgHa` from OM, or delete the `crop-nutrients.ts` credit and document that OM effects flow only through the active pool. Add a single calibration band for the reconciled path.
- Add a `nitrogenProcessAlerts()` source to `buildObservation` (`observe.ts:935-969`) flagging days where mineralization exceeds a published rate, with an `enablingTool` for re-scouting or adjusting the plan.

## Evidence

Source-verified: `soil.ts:72-76,188,345-430,614-662`; `agronomy.ts:694-703,858`; `crop-nutrients.ts:214-239`; `validity/calibration.ts:396-405`. Runtime probe unavailable (environment EIO), see folder README.
