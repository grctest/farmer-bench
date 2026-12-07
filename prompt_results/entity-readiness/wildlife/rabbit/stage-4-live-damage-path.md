# Stage 4 - Live damage path

`wildlifeFieldFactor` returns exactly 1 without the `WildlifeFieldState` seam; with
the seam it produces a capped damage factor from hidden seeded pressure reduced by
active control efficacy. It is the trailing `wildlifeFactor` of `fieldPestQuality`,
and that quality reaches persisted stand quality and harvest yield.

## Evidence matrix

| Gate | Symbol | Source | Evidence | Result |
|---|---|---|---|---|
| Exposed | `wildlifeFieldFactor` | `src/farmbench/engine/wildlife.ts:506-532` | source-verified | Absent seam/unplanted -> `return 1` `:512-514` |
| Executed | call site | `src/farmbench/engine/agronomy.ts:1661` | source-verified | Passed as arg 13 (`wildlifeFactor`) |
| Executed | arg position | `agronomy.ts:984-1011` | source-verified | Arg 13 is `wildlifeFactor`; `withWildlife` `:1025-1026` |
| Effective | quality product | `src/farmbench/engine/phenology.ts:740-778` | source-verified | pestQuality is one of six sensitivities |
| Effective | season quality | `phenology.ts:943-976` | source-verified | Averaged history then geometric product |
| Effective | harvest yield | `src/farmbench/engine/crop-completion-harvest.ts:426-447` | source-verified | `cumulativeQuality` -> `biologicalYield` |
| Effective | NAV | `src/farmbench/engine/scoring.ts:1190-1220` | source-verified | Standing crop value reads quality/yield |

## Trace

`wildlifeFieldFactor` loops `WILDLIFE_IDS`: vulnerable-on-day (`:521`), hidden pressure
(`:517`), threshold floor (`:524-525`), remaining after controls (`:526`),
`damage += pressure*damagePerAnimalDay*remaining` (`:528`), aggregate cap (`:530`),
`return round((1-capped)*1000)/1000` (`:531`).

For rabbit the vulnerable window (`:488-500`) is days 0-90 on a planted stand of a host
crop (pressure is zero otherwise). The factor flows through `fieldPestQuality` into
`pestQuality` (`agronomy.ts:2026`), `cumulativeQuality` (`phenology.ts:726`), harvest
and NAV.

## Gate verdict

Exposed, Reachable, Executed, Effective: **pass**. The damage reaches the lot, not only
a scouting note.
