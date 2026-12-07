# Stages 7–8: resistance across seasons, beneficials and wildlife

Entity `soybean_aphid`. Seed 42, current ruleset, "standard diversified farm",
365 days. Source-only; runtime behaviour not re-probed.

## Evidence matrix

| Aspect | Detail | Symbol | Evidence |
|---|---|---|---|
| Resistance constants | same-mode trip 2, underdose +0.15, tank-mix +0.05 | `application-constraints.ts:1805` | source-verified |
| Resistance live (field) | `fieldMoaResistance` in tick quality and invariants | `agronomy.ts:617-723`, `:1653`, `state/invariants.ts:637` | source-verified |
| Resistance live (spatial) | `resistanceFactorAfterSpray` | `spatial-nutrients-spray-health.ts:861` | source-verified |
| `projectResistanceTrajectory` | advisory-only, no production caller | `pests.ts:1192-1227` | source-verified |
| Beneficial targets | lady_beetle→soybean_aphid; lacewing→soybean_aphid+corn_rootworm | `beneficials.ts:26-35` | source-verified |
| Beneficial live path | `cropRelevantBeneficialSuppression` via `fieldPestSuppression` | `beneficials.ts:335-358`, `agronomy.ts:814-832`, `:1660-1668` | source-verified |
| Suppression floor | `MIN_SUPPRESSION = 0.4` | `beneficials.ts:66` | source-verified |
| Scouting helper | `beneficialFieldFactor` used by `scout_field` | `beneficials.ts:283-303`, `field-work.ts:798` | source-verified |
| Wildlife | `wildlifeFieldFactor` multiplies pest quality | `agronomy.ts:1669` | source-verified |

## Trace and judgement
- **Stage 7: functional with an advisory-only projection.** Repeated same-mode
  sprays on soybean accumulate a real resistance factor consumed by the tick and
  the booking gate (`RESISTANCE_LIMIT`). `projectResistanceTrajectory` remains
  unused in production; `fieldMoaResistance` consumes `resistanceFactorAfterSpray`,
  not the trajectory.
- **Stage 8: functional.** Two beneficials target the aphid and their
  suppression is a live multiplier. `beneficialFieldFactor` is advisory only.
