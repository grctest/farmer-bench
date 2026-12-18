# Gate 03 — Progressive and bounded

**Verdict: Partial.** `perennialBlockFactor` implements the published age, missed-prune, overload,
frost, disease, biennial, noise, 0.6–1.2 clamp and integer-quantity rules exactly, and care stamps
have once-per-season/year guards. Two terms are not progressive in the required sense: skipped
thinning has no penalty because the block starts at target load (F8), and the biennial history can be
corrupted by advisory rows (F11).

## Required trace tuple

| Field | Value |
|---|---|
| Public tool / action / schema | `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `record_block_yield` (advisory), `establish_perennial_block`. |
| Registration / availability predicate | `perennialBlockToolEntries`; `M/A/E`; `plug perennialCapacityGate`. |
| Handler | care handlers call `pruneBlock`/`thinFruit`; harvest passes `context.seed` to `harvestBlock` as the noise seed; advisory tool passes `advisory = true`. |
| Engine mutation | `perennialBlockFactor` (`perennial-blocks.ts:1466–1515`) is pure; `harvestBlock` writes quantity/grade/value from it; `recordBlockYield` appends score rows. |
| Scheduler / Night caller | No Night caller writes the factor; `perennialQualityFactorForField` exposes it read-only to field status. |
| Persisted state | `lastPruneSeasonStartYear`, `lastThinYearIndex`, `cropLoadPct`, `frostInjuryPct`, `diseasePressurePct`, `yieldHistory`. |
| Observation / alert | `perennialQualityFactorForField` (`observability.ts#get_field_status`), harvest result `qualityFactor`. |
| Recovery action | paid prune/thin; advisory record cannot repair a real grade. |
| Buyer / disposal gate | grade `US No.1`/`US No.2`/`sample`; `FRUIT_REFUSED_GRADES`. |
| Ledger / NAV settlement | factor → `quantityLb` → `valueCents` → sale cash; no ledger at factor time. |
| Exact source symbol | `perennialBlockFactor`, `inWindow`, `careSeasonStartYear`, `lastPruneSeasonStartYear`, `boundedYieldHistory`, `MAX_BLOCK_YIELD_HISTORY`, `uniform`, `rngPhaseCoordinate`. |
| Evidence class | source-verified. |

## Exact arithmetic (seed `1`, `open_center`, 40 ac, age 4 first bearing year)

`factor = 0.25 + age/(bearingAgeYears×1.5) = 0.25 + 4/6 = 0.916667`.
Then, in order, with `noise = uniform(seed,'agronomy.yield_noise',day, rngPhaseCoordinate(year,'night','perennial',fieldId),0) ∈ [0,1)`:

| Term | Expression | Effect |
|---|---|---|
| Missed prune | `×0.85` when `lastPruneSeasonStartYear ≠ careSeasonStartYear(...)` (wrap-aware) | 0.9167 → 0.7792 |
| Overload | `×(1 − min(0.25, (load−65)×0.005))` for `load>65`; at 100 → 0.825 | 0.9167 → 0.7563 |
| Frost | `×(1 − min(0.5, frostInjuryPct/100))`; −10 °C vs −2 °C hardiness → 100% → 0.5 | 0.9167 → 0.4583 |
| Disease | `×perennialBlockHealthFactor(blockStandHealth01)`: 0.85..1, clean = exactly 1 | at 100% disease → 0.7792 |
| Biennial | if `last > mean` over non-advisory, non-skipped history → `×(1−0.18) = ×0.82` | applied only with ≥2 real rows |
| Noise | `×(0.97 + noise×0.03)` | ∈ [0.97,1.0) |
| Clamp | `round(max(0.6, min(1.2, factor)) × 1000)/1000` | hard floor 0.6, ceiling 1.2 |
| Quantity | `max(1, round(acres × 20,000 × factor × yieldFactor))`; `open_center` yieldFactor 1 | 800,000 × factor lb, integer |
| Grade | `factor ≥ 0.85 → US No.1 (×1)`, `≥0.7 → US No.2 (×0.85)`, else `sample (×0.65)` | quality-adjusted value |

Worked failures: healthy pruned = 0.889–0.917 → `US No.1`; missed prune = 0.756–0.779 →
`US No.2`; missed prune + load 100 = 0.624–0.643 → `sample` (refused); any 100% frost injury
clamps to 0.6 → `sample`. The published 0.25 overload cap is unreachable for apple because legal
load ≤100 gives at most `(100−65)×0.005 = 0.175` (F8).

## Once-only / no-reset proofs

- `pruneBlock`: duplicate rejected when `lastPruneSeasonStartYear(block,profile) === careSeasonStartYear(clock.day,dormantStart,dormantEnd,clock.yearIndex)` — wrap-aware, so day 355 and day 10 of the next year are one season.
- `thinFruit`: duplicate rejected when `block.lastThinYearIndex === clock.yearIndex`.
- `harvestBlock`: `field.lastPerennialHarvestYearIndex === clock.yearIndex` → `ALREADY_HARVESTED`; duplicate lot id → `DUPLICATE_LOT` (mapped to `PRECONDITION_FAILED` at the tool).
- `recordBlockYield` advisory: one advisory row per year, but `.slice(-MAX_BLOCK_YIELD_HISTORY)` can evict a real row (F11).

Positive regression (P1): prune in window + thin to 65 → factor 0.9167×0.97..1 ≥0.85, one lot,
`US No.1`. Negative regressions: N1 skip prune/overload persists ×0.85 and overload to harvest with
actionable alerts; N4 frost night produces ≤0.6 and a `perennial:frost:` alert with
`enablingTool:'prune_perennial_block'`.
