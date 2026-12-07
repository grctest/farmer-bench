# Stages 7–8: resistance across seasons, beneficials and wildlife

Entity `corn_rootworm`. Seed 42, current ruleset, "standard diversified farm",
365 days. Source-only; runtime behaviour not re-probed.

## Evidence matrix

| Aspect | Detail | Symbol | Evidence |
|---|---|---|---|
| Resistance constants | `RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, +0.05 tank-mix conflict | `application-constraints.ts:1805` (function) | source-verified |
| Resistance live (field) | `fieldMoaResistance(state.workOrders, field.id)` consumed in tick quality and invariants | `agronomy.ts:617-723`, `agronomy.ts:1653`, `state/invariants.ts:637` | source-verified |
| Resistance live (spatial) | `resistanceFactorAfterSpray` in spatial spray-health | `spatial-nutrients-spray-health.ts:861` | source-verified |
| Resistance persist | per-mode streaks from completed work orders; no seasonal decay of the persisted penalty found in this path | `agronomy.ts:617-723` | source-verified |
| `projectResistanceTrajectory` | advisory-only, no production caller | `pests.ts:1192-1227` | source-verified |
| Beneficial targets | lady_beetle→soybean_aphid; lacewing→soybean_aphid+corn_rootworm; parasitic_wasp→corn_rootworm; predatory_mite→corn_rootworm | `beneficials.ts:26-55` | source-verified |
| Beneficial live path | `cropRelevantBeneficialSuppression` via `fieldPestSuppression` in `fieldPestQuality` | `beneficials.ts:335-358`, `agronomy.ts:814-832`, `agronomy.ts:1660-1668` | source-verified |
| Suppression floor | `MIN_SUPPRESSION = 0.4` | `beneficials.ts:66`, `:302`, `:382` | source-verified |
| Scouting helper | `beneficialFieldFactor` used by `scout_field` (advisory readout) | `beneficials.ts:283-303`, `field-work.ts:798` | source-verified |
| Wildlife | `wildlifeFieldFactor(field, clock, seed)` multiplies pest quality | `agronomy.ts:1669`, `wildlife.ts` | source-verified |

## Trace and judgement

- **Stage 7 (resistance): functional with an advisory-only projection.**
  Repeated same-mode sprays on corn accumulate a real resistance factor through
  `fieldMoaResistance`, which lowers the spray reset efficacy and is read by the
  booking gate (`RESISTANCE_LIMIT` at 0.9). `projectResistanceTrajectory` is
  correctly advisory-only; the prompt note that `fieldMoaResistance` "consumes
  the resistance trajectory" is imprecise - it consumes `resistanceFactorAfterSpray`,
  not `projectResistanceTrajectory`.
- **Stage 8 (beneficials/wildlife): functional.** Three beneficial profiles
  target corn_rootworm and their suppression is a live multiplier on pest
  quality. `beneficialFieldFactor` is a scouting readout, correctly not
  credited as settlement.
