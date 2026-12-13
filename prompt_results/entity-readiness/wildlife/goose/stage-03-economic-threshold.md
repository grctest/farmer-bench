# Stage 3 - Economic threshold floor

Question: does `economicThresholdPressure` set the vertebrate pressure floor, and does a below-threshold goose observation avoid silently commanding a purchase?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | single threshold authority | `src/farmbench/engine/pests.ts:1022-1059` (`economicThresholdPressure`) | source-verified | pass |
| Executed | species threshold = cost / (crop value x max loss x efficacy) | `src/farmbench/engine/wildlife.ts:322-339` (`economicThresholdForSpecies`) | source-verified | pass |
| Executed | omitted control resolves to the cheapest target | `src/farmbench/engine/wildlife.ts:329,464-481` (`cheapestControlForSpecies`) | source-verified | pass |
| Effective | threshold gates the damage path | `src/farmbench/engine/wildlife.ts:524-525` (`if (speciesPressure < pressureFloor) continue`) | source-verified | pass |
| Effective | install refuses below payback by default | `src/farmbench/tools/registry/wildlife.ts:141` (`requireEconomicPayback: advisoryOnly !== true`), `wildlife.ts:711-713` (`BELOW_ECONOMIC_THRESHOLD`) | source-verified | pass |
| Observable | below-threshold decision is reported | `src/farmbench/engine/wildlife.ts:345-404` (`wildlifeTreatmentDecision`, `treat` requires threshold and positive net benefit) | source-verified | pass |

## Trace

For goose the cheapest targeting control is `repellent` (900 c/acre, efficacy 0.38), so the default floor is `900 / (100000 x min(0.18, 0.03 x 120) x 0.38) = 0.1316`. `bird_netting` uses `3400 / (100000 x 0.18 x 0.7) = 0.2698`. `economicThresholdPressure` clamps to [0,1] and returns 1 when preventable loss is zero, so a zero-efficacy control can never be "cheap enough".

`install_wildlife_control` passes `requireEconomicPayback: true` unless `advisoryOnly: true`, and a below-threshold decision returns `BELOW_ECONOMIC_THRESHOLD` before any ledger post (`wildlife.ts:711-713` precedes the posting at `:723-735`). So a low goose sighting does not silently buy a control. Caveat: with no fresh sighting and an existing seam, the decision is fed the hidden seeded pressure instead of an observation (`wildlife.ts:699-703`) - see stage 6 and WLD-goose-M2.

## Verdict

Threshold floor: **fully functional** as a guard, with the hidden-pressure input caveat.
