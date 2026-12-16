# Verification - nitrogen MRTN steward

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Performed (source-only)

- Read the prompt in full and the shared context docs.
- Resolved named symbols: `cornMRTNNitrogenBand`, `cornNitrogenRecommendation`, `soybeanNitrogenGuidance`, `SOYBEAN_NITROGEN_CREDIT_BAND`, `ALFALFA_NITROGEN_CREDIT_BANDS`, `cerealRyeImmobilizationPenaltyLbAc`; `fallAnhydrousAllowed`, `wetSpringRetention`, `nitrateCreditDecay`, `splitNitrogenEfficacy`; `cropUptakeShapes`, `cumulativeBetaUptake`, `betaUptakePeak`; `fertilizerNutrientApplication`, `isFertilizerProductId`; soil, soil-test, crop-nutrient and manure symbols.
- Confirmed `get_corn_mrtn_n_rate_band` is registered at `src/farmbench/tools/registry/observe.ts:690`.
- Compared the two `soilTestNitrateCredit` call sites (observe.ts:771 vs registry-work-orders.ts:1452).
- Confirmed `fallPlan` exists only in the schema table and `nutrient-recommendations.ts`.

## Not performed

- No dispatcher probe, fixed-seed run, live provider or full check chain (no operator authorization).
- No runtime success claimed.

## Reproduce

```sh
grep -rn "fallPlan" src/farmbench --include='*.ts'
grep -n "soilTestNitrateCredit(" src/farmbench/tools/registry/observe.ts src/farmbench/tools/registry-work-orders.ts
```
