# Stage 6 — Crop loss and quality

## Scope

The pressure that survives treatment reaches the persisted lot quality or harvested yield for corn, corn_early, a severe `corn_rootworm` outbreak visibly lowers grade or bushels, and the loss is settled at every sale outlet rather than only in a report.

## Evidence matrix

| Gate | Detail | Evidence |
|---|---|---|
| Yield loss | `cumulativeQuality` (includes 0.15-weighted `pestQuality`) multiplies `yieldPotentialPerAcre` via `biologicalYield` at harvest | `crop-completion-harvest.ts:753`, `yield.ts:29-34`, `phenology.ts:928` | `source-verified` |
| Quality/test weight | `grainTestWeightBand(crop.id, cumulativeQuality)`/`harvestTestWeightLbPerBu(crop.id, unit, cumulativeQuality)` derive realized test weight from cumulative quality | `crop-quality.ts:2938+`, `crop-completion-harvest.ts:1468-1472` | `source-verified` |
| Harvest value factor | `pestValueFactor = pestSettledValueFactor({profile: settlementProfile, pressure: diseasePressure})` only when `settlementProfile.kind !== 'disease'` and `diseasePressure > 0` | `crop-completion-harvest.ts:1432-1465` | `source-verified` |
| Settlement coupling | `settlementProfile` is resolved with `persistedProfileId = field.cropQuality.settledPestProfileId` (set at Night), but `diseasePressure` is `stand.infectionPressure` (leaf-wetness disease pressure) | `crop-completion-harvest.ts:1259-1284, 1432-1450`; `crop-zone-commit.ts:625-680` | `source-verified` (defect) |
| Persisted on lot | `pestEconomics` (cost/efficacy/max loss/valueFactor) persisted on the lot; `valueCentsPerUnit = base_price * settledValueFactor - dockage` | `crop-completion-harvest.ts:1474-1484, 1550-1553, 1666` | `source-verified` |
| Same at every outlet | all outlets price from `settledLotPriceCents`, which falls back to `valueCentsPerUnit`; grade ceilings come from the lot | `market-sale-paths.ts:645-820` | `source-verified` |
| Observable | field observation publishes `cumulativeQuality` and `qualityHistory` | `observe-views.ts:4312-4319, 4588` | `source-verified` |

## Trace

1. Daily `pestQuality` accumulates into `qualityHistory` and `cumulativeQuality`.
2. At harvest: `biologicalYield = potential * cumulativeQuality`; `harvestedYield(...)` -> lot `harvestedQuantity`.
3. The lot's `valueCentsPerUnit` bakes in `settledValueFactor` (including `pestValueFactor` when it applies), so every sale (`settledLotPriceCents`) inherits the pest loss; no outlet reads a caller grade to erase it.
4. `pestValueFactor` for an insect profile is driven by `stand.infectionPressure`, not by the rootworm pressure itself.

## Verdict

**Partially functional (source-verified).** A severe rootworm outbreak lowers bushels (through `cumulativeQuality`) and therefore lowers lot value on every outlet. Grade is not directly lowered by rootworm, and the dedicated harvest value factor is only applied when leaf-wetness disease pressure is positive, which under-counts or mis-prices dry-season rootworm (F-02).

## Findings

- F-02 (Medium): harvest pest value factor for `corn_rootworm` is keyed on `stand.infectionPressure` (disease) rather than the insect pressure.
- F-03 (Medium): threshold assumes a linear pressure×max-loss model while realised yield responds through the quality exponent + floor.
