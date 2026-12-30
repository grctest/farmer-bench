# 6. Crop loss and quality

## Scope

Verify surviving waterhemp pressure reaches persisted lot quality or harvested yield for corn, corn_early and soybean; a severe outbreak visibly lowers grade or bushels; the loss is settled at every outlet.

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| Quality floor | `pests.ts#pestQualityFloor` (line 287) | source-verified | `1 - min(1, maxYieldLossPct + (outbreak ? 0.25 : 0))` → waterhemp 0.70 / 0.45 in outbreak |
| Daily pest quality | `agronomy.ts#fieldPestQuality` (line 1047) | source-verified | `max(floor, 1 - pressure)`, seedbank penalty 0.2, beneficials/wildlife factors, spray reset |
| Yield effect | `phenology.ts#advanceCropStandTick` → `dailyGrowthSufficiency` → `biologicalYieldPerAcre` | source-verified | `pestQuality` reduces daily growth sufficiency and the accumulated biological yield |
| Grade effect | `crop-quality.ts#grainTestWeightBand(crop.id, stand.cumulativeQuality)` at harvest | source-verified | lower `cumulativeQuality` lowers realized test weight, which feeds `harvestGradeForCrop` |
| Sale settlement | lot `valueCentsPerUnit` derived at harvest from persisted state; every outlet reads lot state | source-verified | loss is baked into the lot, not a report |
| Harvest pest economics | `applyHarvestCompletion` lines ~1445–1481 | source-verified | gated on `diseasePressure > 0`; for corn/soybean that is `stand.infectionPressure` (disease) only |
| Outbreak visibility | `fieldPestQuality` ceiling/floor under `pest_outbreak` event | source-verified | floor drops from 0.70 to 0.45, lowering bushels and test weight |

## Trace

- **Exposed:** no direct tool; the agent observes `pestQuality`, `expectedLossPct` and the yield limiter readouts.
- **Reachable:** daily Agronomy per planted field, every tick.
- **Executed:** `fieldPestQuality` → `advanceFieldCrop` → `advanceCropStandTick`.
- **Effective:** yield and test weight change; both are persisted on `cropStand` and copied into the harvested lot.
- **Settled:** lot price and grade are state-derived at every sale outlet.

## Status

- Evidence class: `source-verified`
- Outcome: **partially wired** — loss reaches yield/grade through `cumulativeQuality`, but the harvest `pestSettlementEconomics` block is disease-only
- Related finding: F-04
