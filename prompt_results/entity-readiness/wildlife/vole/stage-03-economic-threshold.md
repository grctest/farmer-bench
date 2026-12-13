# Stage 3 - Economic threshold floor

Question: does the threshold authority set vole's floor, and does a below-threshold observation avoid commanding a purchase?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | threshold authority | `src/farmbench/engine/pests.ts:1022-1059` | source-verified | pass |
| Executed | species threshold | `src/farmbench/engine/wildlife.ts:322-339` | source-verified | pass |
| Executed | only targeting control resolves | `wildlife.ts:124-132,329,464-481` (`rodent_control`) | source-verified | pass |
| Effective | gates damage | `wildlife.ts:524-525` | source-verified | pass |
| Effective | install guard by default | `src/farmbench/tools/registry/wildlife.ts:141`; `wildlife.ts:711-713` | source-verified | pass |
| Observable | decision numbers exposed | `wildlife.ts:345-404` | source-verified | pass |

## Trace

`rodent_control` is the only vole-targeting control: 1,400 c/acre, efficacy 0.62. Threshold = `1400 / (100000 x min(0.18, 0.05 x 120) x 0.62) = 1400 / 11160 = 0.1254`. The floor zeroes damage below 0.1254 pressure and the install guard refuses `treat: false` before posting. Caveat: a stale sighting on a seamed field feeds hidden pressure into the decision (`wildlife.ts:699-703`) - WLD-vole-M1.

## Verdict

Threshold floor: **fully functional** as a guard, with the hidden-pressure caveat.
