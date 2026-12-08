# Stage 7-8: resistance across seasons and biological interaction

## Stage 7 - Resistance across seasons

**Verdict: pass (generic chemistry resistance).**

| Gate | Verdict | Evidence |
|---|---|---|
| `resistanceFactorAfterSpray` live | pass | `agronomy.ts#fieldMoaResistance` (`agronomy.ts:620-726`, calls `:663`, `:714`); `spatial-nutrients-spray-health.ts:861`. **source-verified** |
| Constants | pass | `RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, tank-mix `+0.05` (`application-constraints.ts:1794-1797`, `:1805-1826`). **source-verified** |
| Repeated same-mode sprays persist a penalty | pass | Resistance feeds `fieldPestQuality` (`agronomy.ts:1653`) and the spray gate `RESISTANCE_LIMIT` (`field-work-resistance.ts:256-268`). Mechanical weed passes relieve it (`agronomy.ts:686-698`). **source-verified** |
| `projectResistanceTrajectory` advisory | pass | No production caller outside declaration (`pests.ts:1192`). **source-verified** |

## Stage 8 - Beneficial and wildlife interaction

**Verdict: pass (shared live path; no beneficial targets waterhemp).**

| Gate | Verdict | Evidence |
|---|---|---|
| `cropRelevantBeneficialSuppression` live | pass | `fieldPestSuppression` (`agronomy.ts:814-832`) -> `cropRelevantBeneficialSuppression` (`beneficials.ts:335-357`) -> `fieldPestQuality` (`agronomy.ts:1655-1660`). **source-verified** |
| `beneficialSuppression` live | pass | `beneficials.ts:347`, `:354`, `:288`. **source-verified** |
| `wildlifeFieldFactor` live | pass | `agronomy.ts:1661`; `tools/registry/wildlife.ts:199`. **source-verified** |
| `beneficialFieldFactor` advisory in scouting | partial | Passed as a quality input in `scout_field` (`field-work.ts:772-776`); it delegates to live `beneficialSuppression` when a pest id is supplied (`beneficials.ts:288`), so it is not purely advisory by construction. **source-verified** |

The beneficial target gate (`cropRelevantPestIds`, `beneficials.ts:310-314`)
includes waterhemp because it filters only on `cropIds`, but no published
beneficial lists `waterhemp` in `targetPestIds` (`beneficials.ts:24-57`; only
`soybean_aphid` and `corn_rootworm` are targeted), so `beneficialTargetsCrop`
refuses a release aimed at this weed. A permitted release on corn/soybean
suppresses only the pests those profiles name, never waterhemp.
