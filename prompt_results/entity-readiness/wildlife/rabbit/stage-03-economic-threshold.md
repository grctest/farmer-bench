# Stage 3 - Economic threshold floor

Question: does the threshold authority set rabbit's floor, and does a below-threshold observation avoid commanding a purchase?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | threshold authority | `src/farmbench/engine/pests.ts:1022-1059` | source-verified | pass |
| Executed | species threshold | `src/farmbench/engine/wildlife.ts:322-339` | source-verified | pass |
| Executed | cheapest targeting control | `wildlife.ts:115-123,329,464-481` (`repellent`) | source-verified | pass |
| Effective | gates damage | `wildlife.ts:524-525` | source-verified | pass |
| Effective | install guard by default | `src/farmbench/tools/registry/wildlife.ts:141`; `wildlife.ts:711-713` | source-verified | pass |
| Observable | decision numbers exposed | `wildlife.ts:345-404` | source-verified | pass |

## Trace

`repellent` is the only rabbit-targeting control: 900 c/acre, efficacy 0.38. Threshold = `900 / (100000 x min(0.18, 0.035 x min(120, 90)) x 0.38) = 900 / 6840 = 0.1316`. The floor zeroes damage below 0.1316 pressure and the install guard refuses `treat: false` before posting. Caveat: a stale sighting on a seamed field feeds hidden pressure into the decision (`wildlife.ts:699-703`) - WLD-rabbit-M1.

## Verdict

Threshold floor: **fully functional** as a guard, with the hidden-pressure caveat.
