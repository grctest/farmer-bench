# Stage 4 - Live damage path

Question: does `wildlifeFieldFactor` reach persisted yield for crow, and does the separate sunflower bird-damage settlement behave consistently?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | neutral without seam/stand | `src/farmbench/engine/wildlife.ts:506-514` | source-verified | pass |
| Executed | hidden pressure, control reduction, cap | `wildlife.ts:517-531` | source-verified | pass |
| Effective | feeds pest quality at tick | `src/farmbench/engine/agronomy.ts:1693,994-1081` | source-verified | pass |
| Settled | quality product -> cumulativeQuality -> yield | `src/farmbench/engine/phenology.ts:740-778,943-976`; `src/farmbench/engine/crop-completion-harvest.ts:445-449` | source-verified | pass |
| Settled | sunflower bird exposure cuts quantity and grade | `src/farmbench/engine/wildlife.ts:437-462` (`birdDamagePctForExposure`); `src/farmbench/engine/crop-completion-harvest.ts:1106-1121,1151-1157,1307` | source-verified | pass |
| Effective | netting suppresses the harvest bird path | `crop-completion-harvest.ts:1106-1109` (`wildlifeDamageRemainingForSpecies(field,'crow',clock)`) | source-verified | pass |
| Observable | field readout uses the same bird formula | `src/farmbench/engine/observe-alerts.ts:3483-3503` | source-verified | pass |

## Trace

The quality path is shared with goose: daily crow damage <= 0.025 multiplied by `withWildlife` into the pest category, averaged by `seasonQualityIndex` and settled through `cumulativeQuality` at harvest.

The sunflower path is separate and larger: past maturity, `birdDamagePctForExposure` accrues `days x 0.8% x (1 - nettingRemaining)`, capped at 30%. At harvest it multiplies harvested quantity by `(1 - birdDamagePct/100)` and forces a grade ceiling of `US No. 2` at >= 20%. It is persisted on the lot as `birdDamagePct` (`crop-completion-harvest.ts:1307`). Crucially, this path reads only days past maturity and netting - it never reads the seeded crow pressure or the season. A crow-pressure control and a crow harvest control are therefore two disconnected mechanics: netting always saves the same harvest share even at zero crow pressure. Recorded as WLD-crow-M3.

## Verdict

Damage path: **fully functional** for the quality path and the sunflower settlement, but the two crow loss models are not coupled.
