# Crow - stage 02: economic threshold floor and live damage path

Covers section-3 stages 3 and 4. Evidence setup: seed `42`, current ruleset, "standard diversified farm", horizon 365; runtime not re-probed.

## Economic threshold floor (stage 3)

- `economicThresholdPressure` (`src/farmbench/engine/pests.ts:1022`) = `cost / (cropValue x maxLoss x efficacy)`.
- `economicThresholdForSpecies('crow')` (`src/farmbench/engine/wildlife.ts:322`) resolves the only targeting control, `bird_netting` (3400 c/acre, 0.7); `maxLoss = min(0.18, 0.025 x 120) = 0.18`; threshold `= 3400/(100000 x 0.18 x 0.7) = 0.270`.
- Damage path skips species below the threshold (`wildlife.ts:524-525`); install refuses below-payback by default (`registry/wildlife.ts:140`, `wildlife.ts:684-686`).

## Live damage path (stage 4)

- `wildlifeFieldFactor` (`wildlife.ts:506`) returns exactly 1 without a seam or planted stand (`:514`); with a seam it sums `pressure x damagePerAnimalDay x remainingEfficacy`, capped at 0.18 (`:517-531`).
- Called at `src/farmbench/engine/agronomy.ts:1661` as the trailing `wildlifeFactor` of `fieldPestQuality` (`agronomy.ts:984`,`1025-1026`); `pestQ` enters `advanceStage` (`agronomy.ts:2026`), `dailyQualityProduct` (`src/farmbench/engine/phenology.ts:740-778`) and `cumulativeQuality`, which drives yield (`src/farmbench/engine/crop-zones.ts:1078`), grade (`src/farmbench/engine/crop-completion.ts:575-579`) and valuation. Damage reaches persisted yield/quality.
- Second crow channel on sunflower: harvest bird loss `birdDamagePctForExposure` (`wildlife.ts:449`) with `nettingRemaining = 1 - wildlifeDamageRemainingForSpecies(field,'crow',...)` (`src/farmbench/engine/crop-completion-harvest.ts:1106-1122`), bounded by `BIRD_DAMAGE_MAX_PCT = 30`.
- **Window mismatch:** `wildlifeVulnerableOnDay` (`wildlife.ts:488`) requires `day <= 260`, while the seasonal band is positive through day 299. Days 261-299 (39 run days; the original text said 261-300) show crow pressure to scouting but cannot cause `wildlifeFieldFactor` damage (the harvest bird path is independent). See WLD-crow-M4.

## Evidence matrix

| Stage | Public tool/action | Exact schema | Availability | Handler | Engine mutation | Scheduler/Night | Persisted state | Observation/alert | Ledger/NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 threshold | `install_wildlife_control`, `get_wildlife_status` | fallback + `advisoryOnly` | M/A/E; status any | `registry/wildlife.ts:127` | none (decision) | n/a | echoed in data | threshold in recommendations | refuses before cash | `wildlife.ts:322-339` | source-verified |
| 4 damage | (engine, agronomy tick) | n/a | planted + seam + day 40-260 | `wildlifeFieldFactor` | reduces `pestQuality` daily | `createAgronomySystem` tick (`agronomy.ts:1209`) | `cropStand.cumulativeQuality` | stand quality | harvest yield/grade | `wildlife.ts:488-532`,`agronomy.ts:1661` | source-verified |
| 4 harvest birds | `harvest_field` | harvest tool | mature sunflower, delayed | `applyHarvestCompletion` | harvest loss pct | Night settlement | harvest log/lot | grade/quantity | lot value | `crop-completion-harvest.ts:1106-1122`,`wildlife.ts:449-462` | source-verified |

## Verdict

Stage 3: **fully functional** (shared floor live; caveats WLD-crow-03/04 resolved).
Stage 4: **partially functional** - both damage channels reach the lot, but pressure outside the vulnerable window is inconsequential (M4) and the threshold reuses the global cap (L2).
