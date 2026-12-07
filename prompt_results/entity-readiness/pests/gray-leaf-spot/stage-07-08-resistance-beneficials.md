# Stages 7–8: resistance across seasons, beneficials and wildlife

Entity `gray_leaf_spot`. Seed 42, current ruleset, "standard diversified farm",
365 days. Source-only; runtime behaviour not re-probed.

## Evidence matrix

| Aspect | Detail | Symbol | Evidence |
|---|---|---|---|
| Resistance constants | same-mode trip 2, underdose +0.15, tank-mix +0.05 | `application-constraints.ts:1805` | source-verified |
| Resistance live (field) | `fieldMoaResistance` in tick, invariants, gate | `agronomy.ts:617-723`, `:1653`, `state/invariants.ts:637` | source-verified |
| Resistance live (spatial) | `resistanceFactorAfterSpray` | `spatial-nutrients-spray-health.ts:861` | source-verified |
| `projectResistanceTrajectory` | advisory-only | `pests.ts:1192-1227` | source-verified |
| Beneficial targets | only soybean_aphid / corn_rootworm are targeted; no profile names gray_leaf_spot | `beneficials.ts:26-55` | source-verified |
| Beneficial live path | `cropRelevantBeneficialSuppression(field, cropId, clock, activePestIds)`; with `activePestIds=[gray_leaf_spot]` and a corn-relevant set that excludes it, returns 1 | `beneficials.ts:335-358`, `agronomy.ts:1660-1668` | source-verified |
| Scouting helper | `beneficialFieldFactor` in `scout_field` | `beneficials.ts:283-303` | source-verified |
| Wildlife | `wildlifeFieldFactor` multiplies pest quality | `agronomy.ts:1669` | source-verified |

## Trace and judgement
- **Stage 7: functional with an advisory-only projection.** Same-mode
  resistance is a real persisted penalty from completed sprays and is read by
  the booking gate. `projectResistanceTrajectory` remains unused in production.
- **Stage 8: partial for this disease.** No beneficial organism targets
  `gray_leaf_spot`, so `cropRelevantBeneficialSuppression` returns 1 for it and
  the "beneficial release" alternative in the observation path is not available
  to a gray-leaf-spot agent (finding GLS-M1). Wildlife still multiplies quality.
  `beneficialFieldFactor` is advisory only.
