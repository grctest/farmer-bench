# Stage 4 — Best and worst use

Goal: good vs bad rate/timing/variety choices produce different, observable outcomes.

## Evidence matrix

| Behaviour | Symbol (file:line) | Evidence |
|---|---|---|
| Variety ranking discounts late maturity | `engine/varieties.ts:211-233` | source-verified |
| Frost risk discount | `engine/varieties.ts:217-221` | source-verified |
| Remaining-season GDD | `engine/varieties.ts:244-255` | source-verified |
| Population band acceptance | `seed-populations.ts:223-264` | source-verified |
| Planting-window losses | `lat.md/crops.md:43-45`; `timing-curves.ts#calibratedPlantingYieldFactor` | historical/doc + source existence |
| Saved-seed tradeoff | `input-market.ts:820-831`; `registry/inputs.ts:266-279` | source-verified |

## Trace

Wrong variety for the remaining GDD lowers the expected yield factor; frost risk lowers cold-sensitive varieties; out-of-band seed rates are flagged by `assertSeedPopulations`; late planting is priced by the calibrated planting curves.

## Assessment

There are real tradeoffs (maturity vs frost, saved vs certified, late planting), but "worst use" penalties surface mainly as yield-factor discounts rather than explicit warnings at order time. Stage verdict: **partially functional**.
