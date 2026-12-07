# Stage 4 - Live damage path

`wildlifeFieldFactor` returns exactly 1 without the `WildlifeFieldState` seam, and
with the seam it produces a damage factor from hidden seeded pressure reduced by
active control efficacy, capped at `MAX_WILDLIFE_DAMAGE_SHARE`. It is passed as the
trailing `wildlifeFactor` argument of `fieldPestQuality`, and that quality reaches
persisted stand quality and harvest yield.

## Evidence matrix

| Gate | Symbol | Source | Evidence | Result |
|---|---|---|---|---|
| Exposed | `wildlifeFieldFactor` | `src/farmbench/engine/wildlife.ts:506-532` | source-verified | Absent seam or unplanted -> `return 1` `:512-514` |
| Executed | call site | `src/farmbench/engine/agronomy.ts:1661` | source-verified | Passed as arg 13 (`wildlifeFactor`) of `fieldPestQuality` |
| Executed | arg position | `src/farmbench/engine/agronomy.ts:984-1011` | source-verified | Signature arg 13 is `wildlifeFactor = 1`; `withWildlife` at `:1025-1026` |
| Effective | quality product | `src/farmbench/engine/phenology.ts:740-778` | source-verified | `pestQuality` is one of six sensitivities in `dailyQualityProduct` |
| Effective | season quality | `src/farmbench/engine/phenology.ts:943-976` | source-verified | Averages history then takes the geometric product (no per-day compounding) |
| Effective | harvest yield | `src/farmbench/engine/crop-completion-harvest.ts:426-447` | source-verified | `stand.cumulativeQuality` (times grid factor) feeds `biologicalYield` |
| Effective | NAV | `src/farmbench/engine/scoring.ts:1190-1220` | source-verified | Standing crop value reads `cumulativeQuality`/`biologicalYieldPerAcre` |

## Trace

`wildlifeFieldFactor(field, clock, seed)` -> for each `WILDLIFE_IDS` entry:
vulnerable-on-day check (`:521`), hidden pressure (`:517`), threshold floor (`:524-525`),
remaining after controls (`:526`), `damage += pressure*damagePerAnimalDay*remaining`
(`:528`), cap (`:530`), `return round((1-capped)*1000)/1000` (`:531`).
Then `fieldPestQuality(..., wildlifeFactor, ...)` multiplies the pest quality
(`agronomy.ts:1025-1026`) and persists it as `pestQuality` in the daily quality record
(`agronomy.ts:2026`), which `seasonQualityIndex` averages into `cumulativeQuality`
(`phenology.ts:726,943-976`), which harvest and NAV consume.

Vulnerability gate requires a planted stand and the species run-day window
(`wildlife.ts:488-500`). Host-crop exclusion comes from pressure being zero.

## Gate verdict

Exposed, Reachable, Executed, Effective: **pass**. The damage is not merely a scouting
note - it reaches the persisted lot/stand quality and the yield/NAV path.
