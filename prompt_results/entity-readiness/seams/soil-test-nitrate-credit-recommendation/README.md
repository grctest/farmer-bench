# Soil-test → nitrate credit → recommendation seam — current-source audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — state-bound measurement, one-shot settlement and freshness weighting are live; the authoritative recommendation does not consume the measured credit. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, opening: default farm with a planted corn field and cash; sample one field, await business-day turnaround, settle once at Night, then attempt a credited N order. Horizon 365 days / 1460 ticks. **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/precision-agronomy.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/validity-evidence.md`, `lat.md/crops.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher, `bun test`, check chain or live provider was run. Runtime **not re-probed**.

## Live authority (source-verified)

`engine/soil-test.ts#createSoilTestRecord:353` (state composites, seeded 1/2/3-business-day turnaround), `#soilTestNitrateCredit:471` (freshness half-life 30 d, invalid analytes → null), `#settleSoilTestNitrateCredits:514` (stamped `nitrateCreditSettlement`, applied via `applyNutrientFlux`), called by `engine/strip-trials.ts#settleStripTrialsNight:307` from `engine/finance-system.ts:149`. `engine/nutrient-recommendations.ts#authoritativeCreditedNRecommendation:454` consumes a caller-supplied `soilNitrateLbNPerAcre`; its only production caller is `tools/registry-work-orders.ts:1113`, which passes `{ previousCropId: 'corn' }` only. Observation: `tools/registry/observe.ts:750-759` computes `nitrateCreditLbAc` from the latest completed test for `get_corn_mrtn_n_rate_band`. Uptake/quality: `engine/crop-nutrients.ts#applyCropNutrientUptake:187` via `engine/agronomy.ts:908`, `engine/yield.ts#yieldPotential` and `engine/soil.ts#nutrientSufficiency` read the credited soil pool.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| STN-01 | High | `authoritativeCreditedNRecommendation` never receives the soil-test credit; its `soilNitrateLbNPerAcre` input is unwired in the only production caller |
| STN-02 | Medium | `request_soil_test` contains a second, immediate credit writer independent of Night settlement |
| STN-03 | Medium | Nitrate-credit settlement is coupled to the strip-trial Night pass rather than an explicit finance pass |

## Now-fixed items

State-bound measurement from composites (`createSoilTestRecord:404`), freshness/composite weighting and fail-closed invalidation (`soilTestNitrateCredit:476-511`), one-shot settlement stamp (`settleSoilTestNitrateCredits:527,546`), specific observation of credit (`observe.ts:750`) and a live Night caller (`finance-system.ts:149`) all reproduce as implemented. The credit reaches `applyCropNutrientUptake` through the soil N pool.

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-measurement-authority.md](stage-01-measurement-authority.md) | PASS |
| 2 | [stage-02-one-shot-credit.md](stage-02-one-shot-credit.md) | PASS with STN-02/STN-03 |
| 3 | [stage-03-recommendation-authority.md](stage-03-recommendation-authority.md) | **FAIL — STN-01** |
| 4 | [stage-04-application.md](stage-04-application.md) | PARTIAL |
| 5 | [stage-05-quality-and-grade.md](stage-05-quality-and-grade.md) | PASS |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** CLN-01 remains High/OPEN and SM-03 remains open; economics not runtime-probed.
- **Resolved since prior audit:** 2 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 2 finding group(s): CLN-01; SM-03.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
