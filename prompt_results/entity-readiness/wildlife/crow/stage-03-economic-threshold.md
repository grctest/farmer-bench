# Stage 3 - Economic threshold floor

Question: does the threshold authority set crow's pressure floor, and does a below-threshold crow observation avoid silently commanding a purchase?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | one threshold authority | `src/farmbench/engine/pests.ts:1022-1059` | source-verified | pass |
| Executed | species threshold from cost/value/loss/efficacy | `src/farmbench/engine/wildlife.ts:322-339` | source-verified | pass |
| Executed | cheapest targeting control by default | `wildlife.ts:329,464-481` | source-verified | pass |
| Effective | gates damage | `wildlife.ts:524-525` | source-verified | pass |
| Effective | install guard by default | `src/farmbench/tools/registry/wildlife.ts:141`; `wildlife.ts:711-713` | source-verified | pass |
| Observable | decision exposes threshold and net benefit | `wildlife.ts:345-404` | source-verified | pass |

## Trace

Crow is targeted only by `bird_netting` (3,400 c/acre, efficacy 0.7). `economicThresholdForSpecies('crow')` = `3400 / (100000 x min(0.18, 0.025 x min(120, 220)) x 0.7)` = `3400 / 12600` = 0.2698. The floor is applied in `wildlifeFieldFactor` before any damage is counted, and the public install refuses `treat: false` before posting. Caveat: when the sighting is stale and a seam exists, the decision is fed hidden pressure (`wildlife.ts:699-703`) - WLD-crow-M1.

## Verdict

Threshold floor: **fully functional** as a guard, with the hidden-pressure caveat.
