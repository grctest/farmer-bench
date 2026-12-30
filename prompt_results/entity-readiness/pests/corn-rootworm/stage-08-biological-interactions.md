# Stage 8 — Beneficial and wildlife interaction

## Scope

`beneficialSuppression` / `cropRelevantBeneficialSuppression` (live) and `wildlifeFieldFactor` interact with the same pest pressure, and `beneficialFieldFactor` is correctly advisory rather than settlement.

## Evidence matrix

| Gate | Detail | Evidence |
|---|---|---|
| Profiles | `lacewing` (targets `corn_rootworm`, eff. 0.3) and `parasitic_wasp` (targets `corn_rootworm`, eff. 0.4) | `beneficials.ts:21-47` | `source-verified` |
| Live suppression | `cropRelevantBeneficialSuppression(field, cropId, clock, activePestIds)` -> `beneficialSuppression(field, pestId, clock)` (active, same-year, `untilDay`) | `beneficials.ts:464-512` | `source-verified` |
| Live caller | `fieldPestSuppression` (`agronomy.ts:870`) called for whole field (`agronomy.ts:1755+`) and zones (`agronomy.ts:2266`) into `fieldPestQuality` (`withBeneficials`) | `agronomy.ts:1096-1101` | `source-verified` |
| Release | `release_beneficials` (`field-work.ts:1876`, phase `M/A/E`) charges ledger, caps 6 active per field, refuses a crop with no targeted guild, decrements an input lot | `beneficials.ts` `releaseBeneficials`; `field-work.ts:1876-1950` | `source-verified` |
| Winter kill | `isActiveBeneficialRelease` requires same `yearIndex`, so a release does not persist into the next season | `beneficials.ts:70-80` | `source-verified` |
| Advisory helper | `beneficialFieldFactor` is called only by `scout_field` (`field-work.ts:799`) to seed the scout quality read; not by settlement | `beneficials.ts:412-432`; `field-work.ts:799` | `source-verified` |
| Wildlife | `wildlifeFieldFactor(field, clock, seed)` returned into `fieldPestQuality` via `withWildlife` (multiplies quality); `economicThresholdForSpecies` sets the vertebrate pressure floor using `economicThresholdPressure` | `wildlife.ts:595-621, 411-430`; `agronomy.ts:1756, 2268, 1102-1105` | `source-verified` |
| Shared pressure | Beneficials and wildlife both act on the same `fieldPestQuality` pressure that carries `corn_rootworm` (`pestPressureComponents`) | `agronomy.ts:1047-1135` | `source-verified` |

## Trace

1. `release_beneficials` -> `releaseBeneficials` validates target crop/guild, charges cash, appends a bounded active release to `field.beneficials`.
2. On each tick, `fieldPestSuppression` -> `cropRelevantBeneficialSuppression` with `pestProfileIdsForPressure(...)` -> `beneficialSuppression` returns a `<= 1` multiplier (`>= MIN_SUPPRESSION 0.4`).
3. `fieldPestQuality` applies `withBeneficials(quality) = 1 - (1 - quality) * factor` and `withWildlife(...) = quality * wildlifeFactor`, so both lift/lower the quality integral that settles into `cumulativeQuality`.
4. `wildlifeFieldFactor` is 1 when no wildlife seam exists (opt-in); `economicThresholdForSpecies` shares `economicThresholdPressure`.

## Verdict

**Functional (source-verified).** Beneficial suppression and wildlife flow through the same live pressure and quality settlement; `beneficialFieldFactor` is advisory-only.

## Findings

- None open in this stage.
