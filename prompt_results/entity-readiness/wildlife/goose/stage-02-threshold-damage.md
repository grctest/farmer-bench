# Goose - stage 02: economic threshold floor and live damage path

Covers section-3 stages 3 and 4. Evidence setup: seed `42`, current ruleset, "standard diversified farm", horizon 365; runtime not re-probed.

## Economic threshold floor (stage 3)

- `economicThresholdPressure` (`src/farmbench/engine/pests.ts:1022`) = `cost / (cropValue x maxLoss x efficacy)`.
- `economicThresholdForSpecies('goose')` (`src/farmbench/engine/wildlife.ts:322`) resolves the cheapest targeting control = `repellent` (900 c/acre, 0.38); `maxLoss = min(0.18, 0.03 x 120) = 0.18`; threshold `= 900/(100000 x 0.18 x 0.38) = 0.132`. With `bird_netting` it is `3400/(100000 x 0.18 x 0.7) = 0.270`.
- Damage path skips species below `economicThresholdForSpecies(id)` (`wildlife.ts:524-525`); install refuses below-payback by default (`registry/wildlife.ts:140`, `wildlife.ts:684-686`).

## Live damage path (stage 4)

- `wildlifeFieldFactor` (`wildlife.ts:506`) returns exactly 1 without a seam or a planted stand (`wildlife.ts:514`).
- With a seam it sums `pressure x damagePerAnimalDay x remainingEfficacy`, capped at 0.18 (`wildlife.ts:517-531`).
- Called at `src/farmbench/engine/agronomy.ts:1661` as the trailing `wildlifeFactor` of `fieldPestQuality` (`agronomy.ts:984`, `1025-1026`); `pestQ` enters `advanceStage` (`agronomy.ts:2026`), `dailyQualityProduct` (`src/farmbench/engine/phenology.ts:740-778`) and `cumulativeQuality`, which drives yield (`src/farmbench/engine/crop-zones.ts:1078`), test weight/grade (`src/farmbench/engine/crop-completion.ts:575-579`) and valuation. Damage therefore reaches persisted yield/quality.
- **Window mismatch:** `wildlifeVulnerableOnDay` (`wildlife.ts:488`) requires `clock.day <= vulnerableToDay (=150)`, while `wildlifePressure` is positive through day 209. Days 151-209 (59 run days; the original text said 151-210) show goose pressure to scouting (and feed the install decision's `targetObservedPressure`) but can never cause damage. See finding WLD-goose-M4.

## Evidence matrix

| Stage | Public tool/action | Exact schema | Availability | Handler | Engine mutation | Scheduler/Night | Persisted state | Observation/alert | Ledger/NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 threshold | `install_wildlife_control`, `get_wildlife_status` | fallback + `advisoryOnly` | M/A/E; status any | `registry/wildlife.ts:127` | none (decision) | n/a | echoed in data | threshold in recommendations | refuses before cash | `wildlife.ts:322-339`,`pests.ts:1022` | source-verified |
| 4 damage | (engine, agronomy tick) | n/a | planted + seam + day<=150 | `wildlifeFieldFactor` | reduces `pestQuality` daily | `createAgronomySystem` tick (`agronomy.ts:1209`) | `cropStand.cumulativeQuality` | stand quality | harvest yield/grade | `wildlife.ts:488-532`,`agronomy.ts:1661` | source-verified |

## Verdict

Stage 3: **fully functional** (shared floor is live; caveats WLD-goose-03/04 resolved).
Stage 4: **partially functional** - transport is live, but pressure outside the vulnerable window is inconsequential (M4) and the per-species threshold reuses the global cap (L2).
