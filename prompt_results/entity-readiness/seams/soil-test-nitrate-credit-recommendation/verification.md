# Verification — soil-test → nitrate credit → recommendation

## Frame

Seed **7**, ruleset `standard`, default opening (a planted corn field with cash for a soil test), horizon 365 days / 1460 ticks. Source-only: no `bun test`, check chain, dispatcher probe or live provider. Runtime **not re-probed**; economics **not verifiable**.

## Evidence classes

| Class | Instances |
|---|---|
| source-verified | All stage matrices, findings and symbol citations |
| committed-artifact | `lat.md/precision-agronomy.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/validity-evidence.md`, `lat.md/crops.md`, README, CHANGELOG |
| runtime-probed | None |
| historical | Prior reports — used only to frame probe candidates |

## Source symbols read

`soil-test.ts` (`createSoilTestRecord`, `soilTestResultAvailable`, `soilTestNitrateCredit`, `settleSoilTestNitrateCredits`, `assertSoilTestRecord`, `assessSoilTestSamplingConditions`), `nutrient-recommendations.ts` (`authoritativeCreditedNRecommendation`, `cornNitrogenRecommendation`), `tools/registry-work-orders.ts:1108-1121`, `tools/registry/field-work.ts:880-1008`, `tools/registry/observe.ts:741-784`, `engine/strip-trials.ts:303-311`, `engine/finance-system.ts:130-151`, `engine/crop-nutrients.ts#applyCropNutrientUptake`, `engine/agronomy.ts:908`.

## Gap re-verification summary

| Prompt stage | Current source | Disposition |
|---|---|---|
| Measurement authority | state composites, no caller nitrate | **resolved** |
| One-shot credit | stamp + invariant live; two writers | **open STN-02/STN-03** |
| Recommendation authority | caller parameter unwired in production | **open STN-01** |
| Application | credited soil pool reaches uptake; order advisory | partial |
| Quality and grade | sufficiency from credited pool; forged test rejected | **resolved** |

No source, test, config, `lat.md`, prompt, golden or reference artifact was modified.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/soil.ts#createSoilTestRecord`, `engine/strip-trials.ts#stripTrialAlerts/#stripTrialYearReady`, `engine/crop-zones.ts#zoneStandPlanterParity`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 2 resolved finding group(s), 2 still open (CLN-01, SM-03).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
