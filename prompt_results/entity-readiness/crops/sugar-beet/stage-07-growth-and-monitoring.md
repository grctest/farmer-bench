# Stage 07 — Growth and monitoring

**Verdict: Partially functional** — the stand advances and sugar/tare is projected, but N-stress and a next-enabling-tool readout are missing for sugar beet (F-06).

## Evidence matrix

| Gate | Verification | Source symbol | Evidence |
|---|---|---|---|
| Exposed | Stages: planted → emergence → vegetative → flowering → grain_fill → mature are published by `stageForGdd`/`stageForStandGdd` (sugar-beet alias `root bulking = grain_fill`) | `engine/phenology.ts:538,654`, `tools/registry/observability.ts:2188-2225` | source-verified |
| Reachable | `get_field_status` returns the live stand (`stage`, `gddAccrued`, `gddTarget`, `emergedPlantsPerAcre`, `cumulativeQuality`); `get_crop_guide` returns the stage list | `tools/registry/observability.ts:1021-1047` | source-verified |
| Executed | `createCropStand` opens the stand at planting; the agronomy tick calls `advanceCropStandTick` with `quarterlyCropGdd` + `effectiveGddForDay`; `dailyQualityProduct` folds the stress channels; `photoperiodFactor` is neutral for sugar beet | `engine/phenology.ts:446,751,882,1198`, `engine/agronomy.ts:2060-2090` | source-verified |
| Effective | `sugarBeetQuality` projects sugar 11–21%, tare 4–20%, grade and value factor from `cumulativeQuality`, soil N and soil water; `sugarBeetStorability` projects curing days and storability | `engine/crop-quality.ts:345,584`, `tools/registry/observability.ts:1030-1047` | source-verified |
| Observable | `get_field_status` publishes `sugarBeetQuality` (sugar/tare/grade/valueFactor/rootBulkingStage) plus `waterStressKy`, `etDeficitFactor`, `etDeficitMm`, `nutrientUptakeKgHa`, `frostEscape` | `tools/registry/observability.ts:1021-1060`, `engine/observe-views.ts:6020-6090` | source-verified |
| Observable — **gap** | Nitrogen stress index, `daysBehind` and `nextEnablingTool` exist only in the sorghum-only branch (`stand.cropId === 'sorghum'`); sugar beet receives no nitrogen-stress number and no next-enabling-tool. `rootBulkingStage` is the static string `'grain_fill'`, not a predicted date | `tools/registry/observability.ts:952-984,1040-1047` | source-verified |
| Effective — **F-06** | Because the N-stress channel is not surfaced, an agent cannot see that a sugar-beet stand is N-limited except via low `cumulativeQuality`; a lagging stand or low sucrose trajectory is visible only indirectly | `tools/registry/observability.ts:952-984` | source-verified |

## Trace notes

- `predictedFloweringDay` is published (generic GDD-fraction projection); it is not the sugar-beet "bolt" analogue.
- `advanceStandDayWithClimate` is a test-only helper; `advanceCropStandTick` is the live per-day authority (documented).
- `cumulativeQuality` is not surfaced in `get_field_status` (it is in `get_observation`), so the field-status sugar projection is the main quality readout an agent sees.

## Relevant findings

- F-06 (Medium): `get_field_status` lacks a sugar-beet nitrogen-stress index, a predicted bulking/maturity date and a next-enabling-tool.
