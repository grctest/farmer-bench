# Stage 7-8: resistance across seasons and biological interaction

## Stage 7 - Resistance across seasons

**Verdict: pass (generic chemistry resistance).**

| Gate | Verdict | Evidence |
|---|---|---|
| `resistanceFactorAfterSpray` live | pass | `agronomy.ts#fieldMoaResistance` (`agronomy.ts:620-726`); `spatial-nutrients-spray-health.ts:861`. **source-verified** |
| Constants | pass | `application-constraints.ts:1794-1797`, `:1805-1826`. **source-verified** |
| Repeated same-mode sprays persist a penalty | pass | Feeds `fieldPestQuality` (`agronomy.ts:1653`) and the `RESISTANCE_LIMIT` spray gate (`field-work-resistance.ts:256-268`). **source-verified** |
| `projectResistanceTrajectory` advisory | pass | No production caller (`pests.ts:1192`). **source-verified** |

## Stage 8 - Beneficial and wildlife interaction

**Verdict: pass (shared live path).**

| Gate | Verdict | Evidence |
|---|---|---|
| `cropRelevantBeneficialSuppression` live | pass | `agronomy.ts:814-832` -> `beneficials.ts:335-357` -> `fieldPestQuality` (`agronomy.ts:1655-1660`). **source-verified** |
| `beneficialSuppression` live | pass | `beneficials.ts:347`, `:354`. **source-verified** |
| `wildlifeFieldFactor` live | pass | `agronomy.ts:1661`; sunflower bird damage also uses the wildlife path (`crop-completion-harvest.ts:1106-1122`). **source-verified** |
| `beneficialFieldFactor` advisory in scouting | partial | Quality input in `scout_field` (`field-work.ts:772-776`); delegates to live suppression when a pest id is given (`beneficials.ts:288`). **source-verified** |

The beneficial target gate includes `dry_bean_sclerotinia` for dry bean and
sunflower through `cropRelevantPestIds` (`beneficials.ts:310-314`).
