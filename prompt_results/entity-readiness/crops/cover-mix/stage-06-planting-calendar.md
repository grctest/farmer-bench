# Stage 6 — Planting calendar: right, too early, too late

**Verdict: Partially functional** (source-verified). No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
| --- | --- | --- |
| Window Sep 1 – Oct 5, no published optimum | `cover_mix.json#planting.window`, `optimal_window: null` | source-verified |
| Window is advisory / non-blocking warning | `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning` called from planting/observing; no hard refusal | source-verified |
| `PLANTING_SLOPES.cover_mix` optimum day 258, early 0.001, late 0.003, min soil 4 °C | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.cover_mix` | source-verified |
| `plantingDateYieldFactor` applies | `crop-completion.ts#applyPlantCompletion` uses `timingSlopeForCrop('cover_mix')` when no calibrated window | source-verified |
| `calibratedPlantingYieldFactor` not applicable | `CALIBRATED_PLANTING_CROP_IDS` excludes cover_mix | source-verified |
| `soilTemperatureGate('cover_mix')` min 4 °C | `timing-curves.ts#soilTemperatureGate`, `PLANTING_SLOPES.cover_mix.minSoilTempC` | source-verified |
| `calibratedPlantingSoilTempGate` not applicable | same calibrated set excludes cover_mix | source-verified |
| Final planting date day-of-year 278 (Oct 5) | `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.cover_mix = 278` → `FINAL_PLANTING_DAYS` | source-verified |
| Post-deadline void-insurance factor 0.7 | `timing-curves.ts#FINAL_PLANTING_VOID_FACTOR = 0.7`; applied to planting fitness in `applyPlantCompletion` (`lateInsuranceFactor`) | source-verified |
| Null-yield semantics: cover_mix is `isCoverCrop` so `yieldPotentialPerAcre = 0`; planting fitness feeds `coverMixBiomassKgHa` via `stand.plantingFitness` | `crop-completion.ts#applyPlantCompletion` (`isCoverCrop` branch), `phenology.ts#coverMixBiomassKgHa` | source-verified |
| Replant work order rebinds seed/machine | `registry-work-order-planting.ts` replant path; `crop-zones.ts#replantZone`; `remainingSeasonGdd`/`canReplantZone` | source-verified |
| Prevented-planting insurance uses same calendar | `preventedPlantingEncumbranceAcresForCrop` in planting; `FINAL_PLANTING_DAYS` shared with insurance engine | source-verified |

## Trace

- **Tools:** `plant_field` (window warning, `plantingWindow` in response), `terminate_crop` (failed stand), `get_replant_advice` (late tiers), `get_field_status`.
- **Handler:** `createPlantingWorkOrder` → `createZonedPlantingWorkOrder` (when zones exist) or legacy whole-field; `applyPlantCompletion` on completion.
- **Gates:** `soilTemperatureGate` (4 °C) via `germinationFactor` / zoned `plantingSeedbedAssessment`; `COLD_SEEDBED_ZERO_YIELD` for zoned; `FINAL_PLANTING_VOID_FACTOR` applies to fitness.
- **Observation:** `get_field_status` `plantingWindow`, `get_replant_advice` late tiers; `plantingWindowDeadlines` (uses `finalPlantingRunDay`, excludes cover_mix? it includes final date day 278).
- **Persisted state:** `stand.plantingDay`, `plantingFitness`, `plantingYear`, `seedQuality`, `populationFactor`.

## Gaps

- The Sep 1–Oct 5 window is not a hard gate; an agent can plant in July or November with only a warning plus the numeric fitness slope.
- `finalPlantingOverride` is refused on zoned planting (`VALIDATION_ERROR: coverage is derived from published state`); whole-field path allows it — inconsistent semantics.
- Coast/early-warning: no published optimum for cover_mix (by design, but the slope `optimalDay: 258` is a hidden implicit optimum).

**Verdict: Partially functional.** Calendar data and gates are live for the crop, with the window advisory rather than enforced.
