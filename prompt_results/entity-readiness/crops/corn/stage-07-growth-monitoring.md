# Stage 7 - Growth and monitoring

## Verdict

**Partially functional.** The stand advances through GDD/stage/quality with real climate modifiers and the status tool is rich, but `advanceStandDayWithClimate` is exported and never called (CG-03); climate is applied by the agronomy path around `advanceStandDay` instead.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Stand creation | `createCropStand` records crop, variety, base/upper temps, GDD target (clamped), planting date, population, seed quality, soil multiplier, planting fitness, yield potential | `src/farmbench/engine/phenology.ts#createCropStand` | source-verified |
| GDD | Daily GDD from min/max temperature with the 10/30 C basis; effective GDD includes solar/photoperiod modifiers | `src/farmbench/engine/phenology.ts#gddForDay`, `src/farmbench/engine/agronomy.ts#effectiveGddForDay` | source-verified |
| Stage | Stage from accumulated GDD; the current stage authority is `stageForStandGdd`, with `stageForGdd` in the agronomy/qa paths | `src/farmbench/engine/phenology.ts#stageForStandGdd`, `#stageForGdd` | source-verified |
| Climate | Photoperiod and solar modifiers are applied by the agronomy tick and are published in observation | `photoperiodFactor`, `solarGddModifier`, `src/farmbench/engine/observe-views.ts` | source-verified |
| **Dead wrapper** | `advanceStandDayWithClimate` bundles GDD + photoperiod + solar + quality, but has zero callers; the live path calls `advanceStandDay` and applies climate in agronomy | `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` vs `#advanceStandDay` | source-verified (CG-03) |
| Vernalization | Included only when the catalog says so; corn is `vernalization_included: false`, so the chilling machinery is inert for corn | `src/farmbench/catalog/data/crops/corn.json`, `src/farmbench/engine/phenology.ts#vernalizationProgress` | source-verified |
| Quality | `dailyQualityProduct` is stage-gated and accumulates into `cumulativeQuality`; pollination is kept as a separate yield multiplier | `src/farmbench/engine/phenology.ts#dailyQualityProduct` | source-verified |
| Monitoring | `get_field_status` publishes population, stage, predicted flowering, water/N stress, quality history and enabling tools | `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe.ts#buildObservation` | source-verified |

## Trace

Growth is GDD-driven with stage-dependent quality sensitivity, and the observation surface exposes every quantity an agent needs to decide on irrigation, spray or harvest. The one defect is a dead convenience wrapper: it duplicates a composition that the real caller performs in agronomy, so a future edit to the wrapper would silently not affect the game.

## Findings

- **CG-03 (Low)** - `advanceStandDayWithClimate` has no caller.
