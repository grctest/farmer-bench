# Gate 03 — Progressive and bounded

| Trace field | Value |
|---|---|
| Public tool/action and schema | `harvest_perennial_block` (`fieldId`/`field_id`); `thin_perennial_fruit` (`fieldId`, `cropLoadPct`); `prune_perennial_block` (`fieldId`); the factor is also exposed read-only by `get_field_status` (`perennialQualityFactor`) and `get_perennial_status`. |
| Registration / availability predicate | `phase: 'M/A/E'` for the mutation; reads phase `'*'`. |
| Handler | `harvest_perennial_block` → `harvestBlock`; `thin_perennial_fruit` → `thinFruit`; `prune_perennial_block` → `pruneBlock`. |
| Engine mutation | `perennialBlockFactor(field, clock, seed)` computes the quality/quantity multiplier used by `harvestBlock`; `thinFruit` sets `cropLoadPct`; `pruneBlock` stamps the dormant season. |
| Scheduler / Night caller | None for the factor; the factor is evaluated on demand at harvest and in field status. |
| Persisted state | `cropLoadPct`, `lastPruneSeasonStartYear`, `lastFrostInjuryYearIndex`/`frostInjuryPct`, `diseasePressurePct`, `yieldHistory`. |
| Observation / alert | `perennialBlockView` publishes `cropLoadPct`, `targetCropLoadPct`, `biennialStrengthPct`, `ageYears` and `yearsToBearing`; `perennialBlockAlerts` publishes the call to action. |
| Recovery action | `prune_perennial_block` clears frost injury and the prune factor; `thin_perennial_fruit` resets the load; `harvest_perennial_block` materialises the factor. |
| Buyer / disposal gate | Grade bands (`≥0.85` US No. 1, `≥0.70` US No. 2, else `sample`) then `FRUIT_REFUSED_GRADES`. |
| Ledger / NAV settlement | No separate penalty posting: the factor changes lot quantity/value, which flows into inventory NAV and `sell_perennial_fruit`. |
| Source symbols | `perennialBlockFactor`, `perennialQualityFactorForField`, `TRAINING_SYSTEM_FACTORS`, `perennialBlockHealthFactor`, `blockWinterInjuryPctForCold` |
| Evidence class | **source-verified** |

## Formula and bounds (source-verified)

```
ageFactor   = 0.25 + age / (bearingAgeYears × 1.5)          age ≥ 1 (apple: age/6)
unpruned    = ×0.85 when lastPruneSeasonStartYear ≠ current care season
overload    = ×(1 − min(0.25, (cropLoadPct − 65) × 0.005))    only when load > 65
frost       = ×(1 − min(0.5, frostInjuryPct / 100))           only when > 0
disease     = 0.85 + health × 0.15                            health = 1 − disease/100
biennial    = ×(1 − 0.18) when ≥ 2 non-advisory, non-skipped rows and last > mean
noise       = ×(0.97 + u × 0.03), u ∈ [0,1)
result      = round(clamp(0.6, 1.2, product) × 1000) / 1000
```

- Age factor: age 1 `0.417`, age 2 `0.583`, age 3 `0.750`, age 4 `0.917`, age 5 `1.083`, age 6
  `1.250 → 1.2`.
- Overload reaches at most `0.825` at the legal maximum load 100 (0.175 < the 0.25 cap), so the
  published 0.25 cap is unreachable for apple (C8).
- Grade thresholds in `harvestBlock`: `≥ 0.85` → `US No. 1` (gradeFactor 1.0); `≥ 0.70` →
  `US No. 2` (0.85); otherwise `sample` (0.65, refused at sale).
- `quantityLb = max(1, round(acres × 20,000 × factor × trainingYieldFactor))`;
  `valueCents = round(quantityLb × 45 × gradeFactor)`.

## Worked examples (40 ac, open_center, noise 0.97..1.00)

| Case | Factor | Grade | Quantity lb | Book value ¢ |
|---|---|---|---|---|
| age 4, pruned, load 65 | 0.889–0.917 | US No. 1 | 711,200–733,600 | 32,004,000–33,012,000 |
| age 4, unpruned, load 65 | 0.756–0.779 | US No. 2 | 604,800–623,200 | 23,133,600–23,837,400 |
| age 4, unpruned, load 100 | 0.624–0.643 | sample | 499,200–514,400 | 14,601,600–15,046,200 (refused) |
| age 4, unpruned, load 100, frost 50% | 0.600 (clamped) | sample | 480,000 | 14,040,000 (refused) |

Seed 2/3 only move the noise within `[0.97, 1.00)`; none of these cases crosses a grade boundary
from that term alone.

## Gate verdict

**Partially functional.** The factor is progressive and bounded with an explicit `[0.6, 1.2]`
clamp and integer lot quantities, and the prune overload, frost and biennial terms all have live
consumers. Gaps: the 0.25 overload cap is unreachable (C8), `cropLoadPct` never rises on its own so
skipping the annual thin has no penalty (C8), the 900 chill hours have no consumer in the factor
(C9), and the bearing gate counts crop-year indices instead of elapsed time (C4).
