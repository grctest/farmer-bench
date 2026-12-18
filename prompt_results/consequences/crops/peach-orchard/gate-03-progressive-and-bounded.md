# Gate 3 — Progressive and bounded

**Verdict: PARTIAL.** `perennialBlockFactor` is a bounded, integer-safe fold with an explicit clamp,
but its progression terms are incomplete and one is a timing oracle.

## Trace tuple

| Field | Detail |
|---|---|
| Public tool/action and schema | Care and harvest tools (gate 1); the factor is read by `harvest_perennial_block` and by `get_field_status` (`perennialQualityFactor`). |
| Registration / availability predicate | As gate 1; no factor-specific predicate. |
| Handler | `harvest_perennial_block` handler passes the session seed to `harvestBlock`; `get_field_status` calls `perennialQualityFactorForField`. |
| Engine mutation | None directly: `perennialBlockFactor` is a pure read. Its inputs are persisted block/field state. |
| Scheduler / Night caller | `frostInjuryPct` is written by the agronomy Night slice; `diseasePressurePct` has no live writer. |
| Persisted state | `cropLoadPct`, prune/thin stamps, `yieldHistory`, `frostInjuryPct`, `diseasePressurePct`. |
| Observation / alert | `perennialBlockView` publishes load/target/stamps; `perennialQualityFactor` in `get_field_status`; care alerts. |
| Recovery action | Prune ×0.85 term; thin rewrites load; frost injury cleared by prune; disease only by remove/replant. |
| Buyer / disposal gate | Grade ladder in `harvestBlock`; sale refusal for `sample`. |
| Ledger / NAV settlement | Factor changes lot quantity and grade, hence inventory NAV and eventual cash; no separate posting. |
| Exact source symbols | `perennialBlockFactor`, `perennialBlockHealthFactor`, `blockStandHealth01`, `rngPhaseCoordinate`, `uniform`, `MAX_BLOCK_YIELD_HISTORY`. |
| Evidence class | source-verified. |

## Exact factor arithmetic

Formula (`perennialBlockFactor`):

```
base    = 0.25 + age / (bearingAgeYears × 1.5)          age = yearIndex − establishedYearIndex + 1
prune   ×= 0.85                                          when lastPruneSeasonStartYear ≠ current prune season
load    ×= 1 − min(0.25, (load − 60) × 0.005)            only when load > targetCropLoadPct
frost   ×= 1 − min(0.5, frostInjuryPct / 100)             only when frostInjuryPct > 0
disease ×= perennialBlockHealthFactor(health01)          health01 = 1 − diseasePressurePct/100
         perennialBlockHealthFactor = round((0.85 + health01 × 0.15) × 1000)/1000
biennial×= 1 − 0.12                                      only when last real/skipped-excluded score > mean
noise   ×= 0.97 + uniform(seed,'agronomy.yield_noise',clock.day,phase,0) × 0.03
final   = round(clamp(factor, 0.6, 1.2) × 1000) / 1000
```

Peach worked values (age term only):

| age | base | note |
|---|---|---|
| 1 | 0.472 | juvenile year 0 |
| 2 | 0.694 | year 1 |
| 3 | 0.917 | first bearing year |
| 4 | 1.139 | clamped path begins at age 5 (1.361 → 1.2) |

Stacked penalties at age 3 (before noise):

| State | Factor | Grade |
|---|---|---|
| Prune done, load 60 | 0.917 | US No. 1 |
| Missed prune | 0.917 × 0.85 = 0.779 | US No. 2 |
| Prune done, load 80 | 0.917 × 0.9 = 0.825 | US No. 2 |
| Prune done, frost 25% | 0.917 × 0.75 = 0.688 | sample |
| Prune done, frost 50% | 0.917 × 0.5 = 0.459 → clamp 0.6 | sample |
| Prune done, disease 50% | 0.917 × 0.925 = 0.848 | US No. 2 |
| Missed prune + load 100 + frost 100% | 0.917 × 0.85 × 0.8 × 0.5 = 0.312 → clamp 0.6 | sample |

Lot quantity is `max(1, round(acres × 15,000 × factor × trainingYieldFactor))`: integer pounds, never
fractional, always at least 1.

## Analysis

- **Bounded:** the 0.6–1.2 clamp and 3-decimal rounding are explicit; the lot quantity is integer.
- **Progressive:** age rises by year; frost and disease drag while stamped; biennial applies from the
  third bearing year (two prior real entries) when the last score exceeds the mean. No term resets arbitrarily.
- **Defects:**
  - `cropLoadPct` starts at the target and only `thinFruit` writes it; nothing raises load with
    fruit set, so overload cannot arise from neglect and thinning has no beneficial use (**P9**).
  - The noise draw is keyed by `clock.day`, so the same block yields a different settlement factor
    each day of the harvest window and the agent can read it and pick the best day (**P10**).
  - Repeated missed prunes do not compound beyond one ×0.85; the only progressive term is age.
  - `chillHours` (800) never enters the factor (**P14**).
- **No arbitrary reset:** no code clears any factor input at day 365 (see gate 5).

## Gate-specific findings

- **P9 (Medium)** one-sided load mechanic.
- **P10 (Medium)** day-keyed noise is an oracle.
- **P14 (Medium)** chill is unconsumed.
