# Stage 3 — Suppression math and the live seam

**Verdict: Fully functional (source-verified); the settlement seam is live and
`beneficialFieldFactor` is advisory only.**

## The live path

```
BENEFICIAL_PROFILES.parasitic_wasp (efficacy 0.4)
  → beneficialSuppression(field, 'corn_rootworm', clock)            beneficials.ts:489
  → cropRelevantBeneficialSuppression(...)                          beneficials.ts:464
  → fieldPestSuppression(field, cropId, clock, activePestIds)       agronomy.ts:870
  → fieldPestQuality(..., beneficialFactor, ...)                    agronomy.ts:1047
  → withBeneficials (1 - (1 - quality) * factor)                    agronomy.ts:1086
  → cropQuality / cumulativeQuality                                 agronomy.ts:2066; phenology.ts:867
  → harvest biologicalYield = potential * cumulativeQuality         crop-completion-harvest.ts:754
```

| Claim | Evidence | Class |
|---|---|---|
| `beneficialSuppression` computes strongest targeting efficacy and applies the floor | `src/farmbench/engine/beneficials.ts:489-505`: `Math.max(MIN_SUPPRESSION, round((1 - strongest) * 1000) / 1000)`; for efficacy 0.4 → `max(0.4, 0.6) = 0.6` | `source-verified` |
| Crop-aware suppression exists | `cropRelevantBeneficialSuppression` (`beneficials.ts:464`) narrows to `cropRelevantPestIds(cropId)` and, when `activePestIds` is supplied, to pressured guilds; returns exactly 1 with no relevant guild or no release | `source-verified` |
| Settlement caller is `fieldPestSuppression` | `src/farmbench/engine/agronomy.ts:1750` (whole-field harvest/Night path) and `:2269` (zone path) call `fieldPestSuppression` and pass its result into `fieldPestQuality` | `source-verified` |
| `fieldPestQuality` consumes the factor | `withBeneficials` at `agronomy.ts:1086` applies it to both control and no-control branches | `source-verified` |
| `beneficialFieldFactor` is not the settlement path | Its only caller is the scout read at `src/farmbench/tools/registry/field-work.ts:799` (`beneficialFieldFactor` → `beneficialSuppression` when a pest id is given); grep confirms no settlement caller | `source-verified` |
| Night agronomy actually writes the quality | `createAgronomySystem` (`agronomy.ts:1282`) computes `pestQ` and `cropQuality` on the tick and sets `settledPestProfileId`; `systems.ts:255` registers the agronomy system | `source-verified` |
| Suppression reads persisted truth | `fieldPestSuppression` reads `field.beneficials` through the same active predicate (`isActiveBeneficialRelease`), never a caller label | `source-verified` |
| Provenance is visible | `beneficialProvenanceId` (`beneficials.ts:233`) is returned by the handler (`field-work.ts:1935`), by `activeBeneficialReleaseView` (`beneficials.ts:397`) and by the observation catalogue (`observe.ts:498`); register rows at `catalog/provisional.ts:919` and `catalog/source-register.ts:1492` | `source-verified` |

## Effective factor for this entity

For `parasitic_wasp` (`efficacy 0.4`) on corn, `beneficialSuppression` returns
`0.6` while active, so a pest quality of 0.75 (the corn_rootworm floor) becomes
`1 - (1 - 0.75) * 0.6 = 0.85`. The `suppression` value returned to the agent is
the damage multiplier (0.6), not the efficacy (0.4).

## Stage 3 definition of done

| Gate | Result |
|---|---|
| Exposed | pass |
| Reachable | pass |
| Executed | pass in source (handler → ledger → persisted record) |
| Effective | pass — replays on the Night settlement and harvest paths; not runtime probed |
| Observable | pass — `activeBeneficialReleaseView` publishes `suppression`, `daysRemaining`, `targetPestIds` |
| Settled and durable | pass — one ledger pair, invariants cover the record |
| Repeatable and economical | partial — see PW-03 (economics) and PW-05 (window clamp) |

## Note on documentation

`lat.md/precision-agronomy.md#Beneficial insects` still names
`beneficialFieldFactor` as the function that scales pest damage inside
`fieldPestQuality`. The code is correct; the documentation is stale (PW-07).
