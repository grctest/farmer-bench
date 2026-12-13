# Stage 7 - Growth and monitoring

## Verdict

**Partially functional.** The stand advances on the 1,250-GDD target with stage-gated quality and rich status, but `advanceStandDayWithClimate` is a dead wrapper (CE-04), and vernalization is correctly inert.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Stand | `createCropStand` with the clamped variety GDD target (1,150 for `corn_early_95rm`, ceiling 1,250 for the crop) | `src/farmbench/engine/phenology.ts#createCropStand`, `#clampVarietyGddTarget` | source-verified |
| GDD | Daily GDD on the 10/30 C basis; effective GDD adds solar/photoperiod | `phenology.ts#gddForDay`, `src/farmbench/engine/agronomy.ts#effectiveGddForDay` | source-verified |
| Stage | Stage from accumulated GDD (`stageForStandGdd` authority) | `phenology.ts#stageForStandGdd` | source-verified |
| Vernalization | `vernalization_included: false` for corn_early; the chilling machinery is inert | catalog, `phenology.ts#vernalizationProgress` | source-verified |
| Quality | `dailyQualityProduct` is stage-gated and accumulates | `phenology.ts#dailyQualityProduct` | source-verified |
| Monitoring | Field status publishes population, stage, predicted flowering, water/N stress, quality history and next tool | `src/farmbench/engine/observe-views.ts` | source-verified |
| **Dead wrapper** | `advanceStandDayWithClimate` has zero callers; agronomy calls `advanceStandDay` and applies climate itself | `phenology.ts#advanceStandDayWithClimate` vs `#advanceStandDay` | source-verified (CE-04) |

## Trace

Growth is the same engine as corn but against a 1,250 C-day catalog target, so the hybrid's stages arrive earlier. The observation surface exposes the lagging stand and approaching heat window the agent needs. The dead wrapper duplicates a composition that lives in agronomy - a maintenance hazard, not a missing effect.

## Findings

- **CE-04 (Low)** - `advanceStandDayWithClimate` has no caller.
