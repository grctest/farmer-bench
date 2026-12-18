# Gate 3 — Progressive and bounded (apple)

**Verdict: Pass.** `perennialBlockFactor` composes explicit age, pruning, crop-load, frost,
disease and biennial terms, multiplies a bounded noise term, and clamps to `[0.6, 1.2]`
(`src/farmbench/engine/perennial-blocks.ts` lines 1466–1515). The terms worsen with neglect and
there is no arbitrary reset: only paid prune/thin and a new season change them.

## Trace tuple

| Trace item | Evidence |
|---|---|
| Public tool/action and schema | `harvest_perennial_block` (reads the factor at settlement), `prune_perennial_block`, `thin_perennial_fruit`, `get_perennial_status`, `get_field_status` [source-verified]. |
| Registration / availability predicate | `TOOL_REGISTRY` entries; `M/A/E` mutations, `*` reads [source-verified]. |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts` lines 239–357, 358–421, 609–706 [source-verified]. |
| Engine mutation | `#perennialBlockFactor` reads persisted stamps; `#harvestBlock` line 1004 consumes it; `#pruneBlock`/`#thinFruit` write the only reset stamps [source-verified]. |
| Scheduler / Night caller | `perennialBlockFactor` is also called from `src/farmbench/engine/agronomy.ts` line 1845 for every field each tick; the block settlement consumer is `harvestBlock` (the only one, since a pure block has no annual stand) [source-verified]. |
| Persisted state | `establishedYearIndex`, `lastPruneSeasonStartYear`, `cropLoadPct`, `frostInjuryPct`, `diseasePressurePct`, `yieldHistory` [source-verified]. |
| Observation / alert | `perennialQualityFactorForField` is published in `get_field_status` (`src/farmbench/tools/registry/observability.ts` lines 578–585); the biennial history itself is not projected in the block view [source-verified]. |
| Recovery action | Prune (clears frost), thin (lowers load), next year's history. Disease has no recovery except removal/replant [source-verified]. |
| Buyer / disposal gate | The factor becomes lot grade and value before the refusal gate: grade `US No. 1` ≥ 0.85, `US No. 2` ≥ 0.7, else `sample` (`harvestBlock` lines 1017–1024) [source-verified]. |
| Ledger / NAV settlement | Harvest has no ledger entry; the lot enters the inventory NAV bucket at its grade-adjusted value [source-verified]. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` (1466–1515), `#harvestBlock` (1004–1028) [source-verified]. |
| Evidence class | source-verified. |

## Exact arithmetic (apple: bearingAgeYears 4, target load 65, biennial 0.18)

Base age term `0.25 + age / (4 × 1.5) = 0.25 + age/6`:

| Block age | Age term | After missed prune (×0.85) | Grade band |
|---|---|---|---|
| 1 | 0.417 | 0.354 (clamped to 0.6) | no harvest (NOT_BEARING) |
| 2 | 0.583 | 0.496 (clamped to 0.6) | no harvest |
| 3 | 0.750 | 0.638 | no harvest |
| 4 | 0.917 | 0.779 | US No. 2 after a missed prune, US No. 1 with prune |
| 5 | 1.083 | 0.921 | US No. 1 with prune |

Other terms, applied multiplicatively before the clamp:

- **Overload:** `1 − min(0.25, (load − 65) × 0.005)`. At the maximum legal load 100:
  `1 − 0.175 = 0.825`. The 0.25 cap is unreachable for apple because `thinFruit` rejects
  `cropLoadPct > 100` (line 579) [source-verified].
- **Frost injury:** `1 − min(0.5, injuryPct/100)`. 25% injury → ×0.75; 100% → ×0.5
  (lines 1490–1493). `FROST_INJURY_PCT_PER_DEGREE_C` is 25, so a −6 °C night already produces
  100% (lines 724, 747–750).
- **Disease:** `perennialBlockHealthFactor(1 − disease/100) = 0.85 + 0.15 × health`
  (`src/farmbench/engine/crop-quality.ts` lines 2591–2597). 50% disease → ×0.925.
- **Biennial:** ×`(1 − 0.18) = 0.82` when the last real year's score exceeds the mean of the
  real history (lines 1497–1505).
- **Noise:** ×`(0.97 + 0.03 × uniform)` ∈ `[0.97, 1.0]` on the `agronomy.yield_noise` stream,
  phase coordinate from `rngPhaseCoordinate(year, 'night', 'perennial', fieldId)`
  (`src/farmbench/core/rng.ts` lines 99–123) [source-verified].
- **Clamp:** `round(clamp(factor, 0.6, 1.2) × 1000) / 1000` (line 1514).

Worked chains on the 40-acre `F-001` block (yield 20,000 lb/ac):

1. Well cared, age 4, noise 1.0: factor 0.917, quantity
   `round(40 × 20,000 × 0.917 × 1) = 733,600 lb`, grade US No. 1, value
   `733,600 × 45 = 33,012,000¢`.
2. Missed prune only: factor `0.917 × 0.85 = 0.779`, grade US No. 2, value
   `round(40 × 20,000 × 0.779) × 45 × 0.85 = 623,200 × 45 × 0.85 = 23,837,400¢`.
3. Missed prune and load 100: factor `0.917 × 0.85 × 0.825 = 0.643`, grade `sample`
   (refused), book value `round(40 × 20,000 × 0.643) × 45 × 0.65 = 514,400 × 29.25 =
   15,046,200¢` carried in NAV but unsaleable.
4. Frost 100% after prune: `0.917 × 0.5 = 0.458 → clamp 0.6`, grade `sample`.

Boundedness: history is capped at `MAX_BLOCK_YIELD_HISTORY = 4` (line 261), the factor is
clamped, and no Night pass or year rollover resets a care stamp or the history. The only
resets are the paid actions and the natural `yearIndex` change that makes a new season/year
due again.

No arbitrary reset: the frost stamp is not cleared at year rollover (only the paid prune
clears it), the disease stamp is never cleared, and `cropLoadPct` only changes through
`thinFruit` [source-verified].
