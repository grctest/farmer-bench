# Stage 4 - Live damage path

Question: does `wildlifeFieldFactor` return exactly 1 without the seam, apply capped goose damage with the seam, and does that damage reach persisted field yield rather than only a scouting note?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | factor is neutral without the field seam or stand | `src/farmbench/engine/wildlife.ts:506-514` (`wildlifeFieldFactor`) | source-verified | pass |
| Executed | hidden seeded pressure drives damage once the seam exists | `src/farmbench/engine/wildlife.ts:517-529` | source-verified | pass |
| Executed | active control reduces remaining damage | `src/farmbench/engine/wildlife.ts:526,412-431` (`wildlifeDamageRemainingForSpecies`) | source-verified | pass |
| Effective | damage capped at 18% per field-day | `src/farmbench/engine/wildlife.ts:530-531` (`Math.min(MAX_WILDLIFE_DAMAGE_SHARE, damage)`) | source-verified | pass |
| Effective | factor feeds the pest-quality channel at settlement | `src/farmbench/engine/agronomy.ts:1693` (trailing argument), `:994-1081` (`fieldPestQuality`, `withWildlife` at `:1035-1036`) | source-verified | pass |
| Settled | pest quality enters the daily quality product | `src/farmbench/engine/phenology.ts:740-778` (`dailyQualityProduct`) | source-verified | pass |
| Settled | daily product becomes persisted `cumulativeQuality` | `src/farmbench/engine/phenology.ts:701-736,943-976` (`seasonQualityIndex` averages daily records) | source-verified | pass |
| Settled | harvest yield uses `cumulativeQuality` | `src/farmbench/engine/crop-completion-harvest.ts:445-449` (`biologicalYield(potential, cumulativeQuality)`), `src/farmbench/engine/yield.ts:28-33`; valuation `crop-valuation.ts:60` | source-verified | pass |
| Observable | field observation reports the noisy estimate, not hidden truth | `src/farmbench/engine/observe-alerts.ts:3479-3516` | source-verified | pass |

## Trace

`wildlifeFieldFactor(field, clock, seed)` returns 1 unless the field carries `field.wildlife` and a planted stand. With the seam it iterates all five species, skips any species outside its vulnerable window or below its economic floor, multiplies hidden pressure by `damagePerAnimalDay` and the remaining-control fraction, sums, caps at 0.18, and returns `1 - capped` rounded to 3 dp. It is passed as the trailing `wildlifeFactor` argument of `fieldPestQuality` from the Night agronomy tick (`agronomy.ts:1693`), where it multiplies the pest-quality category. That category is one of six weighted categories in `dailyQualityProduct`; `seasonQualityIndex` averages each category over the season and recombines them geometrically, so the persisted stand `cumulativeQuality` carries the loss, and harvest yield is `yieldPotentialPerAcre x cumulativeQuality`.

The path is real, but its economic size is small: for goose alone, daily damage is at most 0.03, and the pest weight for corn/soybean/wheat is 0.15/0.22/0.21. Even a full-pressure every-day season therefore changes harvested yield by at most `1 - 0.97^0.22 = 0.67%` (soybean). This is quantified in stage 8 and WLD-goose-H2.

## Verdict

Damage path: **fully functional** as plumbing (damage reaches persisted yield). It is effective but economically small; there is no harvest-time goose settlement beyond the quality index.
