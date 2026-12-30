# Stage 06 — Yield factor mechanics

**Stage verdict:** partial (source-verified). Every published factor term is
implemented and consumed at harvest; disease and chill are inert (CH-04, CH-05).

## `perennialBlockFactor` term-by-term

`perennialBlockFactor(field, clock, seed)`
(`src/farmbench/engine/perennial-blocks.ts`) returns exactly 1 when there is no
block. For a cherry block:

| Term | Code | Value |
|---|---|---|
| Juvenile age | `0.25 + age / (bearingAgeYears × 1.5)` | `age=1 → 0.3833`; `age=5 → 0.9167` |
| Unpruned | `if (lastPruneSeasonStartYear(block, profile) !== pruneSeason) factor *= 0.85` | ×0.85 |
| Overload | `load > target` → `factor *= 1 − min(0.25, (load − 68) × 0.005)` | up to ×0.75 |
| Winter injury | `frostInjuryPct > 0` → `factor *= 1 − min(0.5, frostInjuryPct / 100)` | up to ×0.5 |
| Disease health | `factor *= perennialBlockHealthFactor(blockStandHealth01(block))` | neutral while no disease writer |
| Biennial | if non-advisory/skipped history length ≥ 2 and `last > mean` → `factor *= 1 − biennialStrength` (0.1) | ×0.9 |
| Noise | `uniform(seed, 'agronomy.yield_noise', clock.day, phase, 0)` → `factor *= 0.97 + noise × 0.03` | 0.97–1.0 |
| Clamp/round | `Math.round(Math.max(0.6, Math.min(1.2, factor)) × 1000) / 1000` | [0.6, 1.2] |

The biennial mean filters `entry.advisory !== true && entry.skipped !== true`,
so advisory observations and skipped-year markers never change the mean or the
slot.

## Consumers

- `harvestBlock` calls `perennialBlockFactor(field, clock, seed)` → sets
  `qualityFactor`, which drives `quantityLb` and the 0.85 / 0.70 grade breaks,
  hence `valueCents`.
- `perennialQualityFactorForField` exposes the same factor in field status.
- `src/farmbench/engine/agronomy.ts` calls
  `perennialBlockFactor(stampedField, context.completedClock, seed)` inside the
  `physicalQualityRaw` composition (≈ line 1880), and the Night pass stamps
  winter injury via `winterInjuryStampedField` (≈ line 1402). A pure block has
  no annual `CropStand`, so that agronomy quality composition is not the
  settlement path for cherry; `harvestBlock` is. This is documented in
  `lat.md/crops.md` § "Orchard and perennial husbandry".

## Persistence

All inputs persist on `field.perennialBlock`: `establishedYearIndex`,
`cropLoadPct`, `lastPruneSeasonStartYear`, `frostInjuryPct`,
`diseasePressurePct`, and `yieldHistory` (bounded to
`MAX_BLOCK_YIELD_HISTORY = 4`, scores 0..1 via `Math.min(1, round(score×100)/100)`).
The disease and chill terms are inert only because their writers/inputs do not
exist; the fields themselves are validated by `assertCropAnimalCareState`.

## Evidence matrix

| Aspect | Source symbol | Detail | Evidence |
|---|---|---|---|
| Age term | `perennialBlockFactor` | `0.25 + age/(5×1.5)` | source-verified |
| Prune term | `perennialBlockFactor` | ×0.85 when current season unpruned | source-verified |
| Overload term | `perennialBlockFactor` | `1 − min(0.25, (load − 68) × 0.005)` | source-verified |
| Injury term | `perennialBlockFactor` | `1 − min(0.5, injury/100)` | source-verified |
| Disease term | `blockStandHealth01` / `perennialBlockHealthFactor` | neutral while no writer (CH-04) | source-verified |
| Biennial term | `perennialBlockFactor` + `recordBlockYield` | ×0.9 only when last > non-advisory mean | source-verified |
| Noise/clamp | `perennialBlockFactor` | 0.97–1.0, clamp 0.6–1.2, round 1e-3 | source-verified |
| Harvest consumer | `harvestBlock` | factor sets quantity and grade | source-verified |
| Agronomy consumer | `agronomy.ts` | called in physical quality; pure blocks have no stand | source-verified |
| Chill listener | `PERENNIAL_PROFILES.cherry.chillHours` | no engine consumer (CH-05) | source-verified |

## Findings

- **CH-04 (Medium):** disease has no live writer; the disease term and alert
  never fire.
- **CH-05 (Medium):** `chillHours = 1000` is not consumed; `chillAccumulatedHours`
  in the view is advisory only.
