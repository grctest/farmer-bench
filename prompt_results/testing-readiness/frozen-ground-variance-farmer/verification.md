# Verification matrix - frozen-ground-variance farmer

Evidence classes: **SV** = source-verified from the named file/symbol; **NR** = runtime not
re-probed.

| # | Claim | Class | Evidence |
|---|---|---|---|
| 1 | Caller variance boolean cannot lift the ban | SV | `src/farmbench/tools/registry/manure.ts#applyManure` lines 480-496 |
| 2 | State variance is matched by kind and crop year | SV | `src/farmbench/engine/manure-application.ts#manureVarianceActive` |
| 3 | No code path writes `manureVariances` | SV | grep over `src/`: only reads and the type in `manure-storage.ts` |
| 4 | Winter rule applies only to liquid manure above 500 AU | SV | `manure-application.ts#manureWinterSpreadAssessment` |
| 5 | Snow-covered branch needs >= 10 cm | SV | `manure-application.ts#MANURE_WINTER_RULES`; tool proxy is 5 cm |
| 6 | Setback breach halves efficacy and records a violation | SV | `manure-application.ts#manureSetbackCheck`; `manure.ts` lines 594-602 |
| 7 | Late incorporation cuts efficacy to 0.7 | SV | `manure-application.ts#manureIncorporationTiming`; `manure.ts` lines 603-615 |
| 8 | Violations append without dedupe | SV | `src/farmbench/engine/compliance.ts#recordViolation` |
| 9 | Frozen-ground breach is recorded twice when both rules fire | SV | `manure.ts` lines 505-526 |
| 10 | Repeat-runoff escalation counts same-call records | SV | `manure.ts` lines 638-648 read `flagged` |
| 11 | Soil nutrients are efficacy-scaled once | SV | `manure.ts#scaleNutrientsByEfficacy`; `src/farmbench/engine/soil.ts#applyNutrients` |
| 12 | MRTN credit applies the efficacy factor once | SV | `src/farmbench/engine/nutrient-recommendations.ts#recordedManureNitrogenCreditLbNPerAcre` |
| 13 | Breach state passes the invariant hub | SV | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `manure-invariants.ts#assertManureApplicationRecords` |
| 14 | Actual efficacy factor, cash and yield for a seeded spread | NR | requires an executed run |

## Not re-probed

The exact `efficacyFactor` for a specific seeded weather/day, and the realized yield effect of
the scaled nutrients. These need the engine running; this audit is source-only.
