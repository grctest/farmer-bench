# Verification record — Lady beetle (`lady_beetle`)

## What was actually done

- Read the design docs named by the prompt (non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`) and the cited `src/farmbench/engine/beneficials.ts`, `agronomy.ts`, `field-work.ts`, `observe.ts`, `observe-alerts.ts`, `pests.ts`, `registry.ts`, `tool-validation.ts` files directly.
- Traced every named symbol to a live caller. `beneficialSuppression`, `cropRelevantBeneficialSuppression` and `fieldPestSuppression` are live; `agronomy.ts.new` is a stale uncompiled duplicate, not a caller.
- **No runtime probe was executed.** No `bun test`, full check chain, live model provider or fixed-seed dispatcher run.

## Persona / seed record

Seed 1 (recorded, not probed), standard ruleset, opening scenario: a soybean field with `soybean_aphid` pressure, opening day 1, horizon 365 days. This is a reproducibility record, not a runtime claim.

## Evidence class inventory

| Claim category | Class | Note |
|---|---|---|
| Profile, cap, expiry, suppression math | source-verified | `beneficials.ts` |
| Release mutation & cost | source-verified | `beneficials.ts#releaseBeneficials` |
| Live settlement path | source-verified | `agronomy.ts#fieldPestSuppression` → `#fieldPestQuality` |
| Tool registration / schema | source-verified | `field-work.ts`, `registry.ts` |
| Observation | source-verified | `observe-alerts.ts:2073`, `observe.ts` |
| 365-day profitability / second season | not probed | no runtime evidence |

## Source symbols checked

`BENEFICIAL_PROFILES`, `MAX_BENEFICIAL_RELEASES_PER_FIELD`, `MIN_SUPPRESSION`, `beneficialInputProductId`, `isActiveBeneficialRelease`, `releaseBeneficials`, `consumeBeneficialLot`, `beneficialProvenanceId`, `activeBeneficialReleaseView`, `beneficialFieldFactor`, `cropRelevantPestIds`, `beneficialTargetsCrop`, `cropRelevantBeneficialSuppression`, `beneficialSuppression`, `fieldPestSuppression`, `fieldPestQuality`, `release_beneficials` tool entry, `exportToolSchemas`, `validateToolArgs`.

## Limitations

A source-only audit can establish a defect or a documentation drift but cannot establish that a dispatcher path succeeds. No claim here should be read as a runtime success report.
