# Stage 7-8: resistance across seasons and biological interaction

## Stage 7 - Resistance across seasons

**Verdict: fully functional as generic chemistry resistance; not profile-specific.**

| Gate | Verdict | Evidence |
|---|---|---|
| `resistanceFactorAfterSpray` live | pass | `agronomy.ts#fieldMoaResistance` rebuilds resistance in completion order from completed sprays (`agronomy.ts:620-726`, calls at `:663`, `:714`); `spatial-nutrients-spray-health.ts:861` also calls it. **source-verified** |
| Constants | pass | `RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, tank-mix `+0.05` (`application-constraints.ts:1794-1797`, `:1805-1826`). **source-verified** |
| Repeated same-mode sprays on potato persist a penalty | pass (generic) | `fieldMoaResistance` feeds `fieldPestQuality` (`agronomy.ts:1653`) and the scouting resistance gate (`field-work-resistance.ts:256-268`). It is keyed by mode of action, not by PVY/blackleg. **source-verified** |
| `projectResistanceTrajectory` advisory | pass | No production caller outside its declaration (`pests.ts:1192`). **source-verified** |

## Stage 8 - Beneficial and wildlife interaction

**Verdict: live path exists; not specific to these profiles.**

| Gate | Verdict | Evidence |
|---|---|---|
| `cropRelevantBeneficialSuppression` live | pass | `fieldPestSuppression` (`agronomy.ts:814-832`) -> `cropRelevantBeneficialSuppression` (`beneficials.ts:335-357`) -> `fieldPestQuality` (`agronomy.ts:1655-1660`). **source-verified** |
| `beneficialSuppression` live | pass | Called inside `cropRelevantBeneficialSuppression` (`beneficials.ts:347`, `:354`) and by `beneficialFieldFactor` when a pest id is supplied (`:288`). **source-verified** |
| `wildlifeFieldFactor` live | pass | `agronomy.ts:1661` feeds `fieldPestQuality`; also `tools/registry/wildlife.ts:199`. **source-verified** |
| `beneficialFieldFactor` scouting helper advisory | partial | In `scout_field` it is passed as the beneficial factor (`field-work.ts:772-776`), where it is an input to a quality read, not a settlement. But it delegates to the live `beneficialSuppression` when a pest id is given (`beneficials.ts:288`), so it is not purely advisory by construction. **source-verified** |

The beneficial target gate uses `cropRelevantPestIds`, which includes
provisional potato profiles because it filters only on `cropIds`
(`beneficials.ts:310-314`). However, no published beneficial lists
`potato_pvy`/`potato_blackleg` in `targetPestIds` (`beneficials.ts:24-57`;
only `soybean_aphid` and `corn_rootworm` are targeted), so
`beneficialTargetsCrop` refuses a release aimed at them and such a release
cannot be purchased. Any release that is allowed on potato suppresses the
shared `fieldPestQuality` potato read that blight dominates, never a
PVY/blackleg settlement.
