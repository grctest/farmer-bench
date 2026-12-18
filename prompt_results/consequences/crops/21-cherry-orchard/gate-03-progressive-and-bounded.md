# Gate 3 — Progressive and bounded

**Verdict: Partially functional.** `perennialBlockFactor` degrades under missed prune, overload,
frost injury, disease and biennial carry-over inside an explicit 0.6–1.2 clamp, and lot quantities
and values are integer-rounded. The progression is incomplete: crop load does not rise by
omission, frost injury can be lowered by a later milder frost with no paid recovery, and extreme
injury/disease cannot kill a block.

| Trace field | Current source |
|---|---|
| Public tool / action | `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`; Night weather via agronomy. |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` handlers → engine functions. |
| Engine mutation | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` (lines 1466–1515); `#thinFruit` (566–609); `#recordBlockWinterInjury` (696–718); `#blockWinterInjuryPctForCold` (733–751); `#perennialQualityFactorForField` (1611–1618). |
| Scheduler / Night caller | `agronomy.ts` line 1370 (injury) and line 1845 (factor read on the stamped field). |
| Persisted state | `cropLoadPct`, `lastPruneSeasonStartYear`, `frostInjuryPct`, `diseasePressurePct`, `yieldHistory` (≤4), `establishedYearIndex`. |
| Observation | `perennialBlockView.nextTool`, `perennialBlockAlerts`, `perennialQualityFactorForField` in `get_field_status` (`src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, line 582). |
| Recovery | Paid prune (clears frost injury), paid thin (sets load), removal + replant for disease. |
| Buyer / disposal | Grade thresholds in `harvestBlock`: `≥0.85 → US No. 1`, `≥0.7 → US No. 2`, else `sample`; grade factors 1 / 0.85 / 0.65. |
| Ledger / NAV | Factor → integer `quantityLb` → integer `valueCents` → book-value sale → NAV inventory→cash. |
| Evidence class | **source-verified** arithmetic; no runtime probe. |

### Exact factor arithmetic (source-derived)

With `age = max(1, yearIndex − establishedYearIndex + 1)` and cherry bearing age 5:

`factor = 0.25 + age / (5 × 1.5)`

- At first bearing (age 5): `0.25 + 5/7.5 = 0.916666…`
- Full care, target load 68, no injury/disease, one real history entry: ×`(0.97 + noise×0.03)` ∈ [0.97, 1.0] → **0.889–0.917** → `US No. 1`.
- Missed prune: `lastPruneSeasonStartYear ≠ careSeasonStartYear` → ×0.85 → `0.9167×0.85 = 0.7792`; ×noise → **0.756–0.779** → `US No. 2`.
- Overload at `cropLoadPct = 100`: `1 − min(0.25, (100−68)×0.005) = 1 − 0.16 = 0.84`. Combined with missed prune: `0.9167×0.85×0.84 = 0.6547` → clamped to **0.6** → `sample` → refused at every cash outlet.
- Frost: `frostInjuryPct = 75` → ×`1 − min(0.5, 0.75) = 0.5`; with `injuryPct = 100` → ×0.5, never zero.
- Disease: `blockStandHealth01 = 1 − disease/100`; `perennialBlockHealthFactor` maps to `0.85 + health×0.15`, so 100% disease → ×0.85.
- Biennial: real history (advisory and skipped excluded) of length ≥2; only when `last > mean` → ×`(1 − 0.1) = 0.9`. Example `[0.70, 0.90]`: last 0.90 > mean 0.80 → ×0.9. A low year after a high year is not penalised.
- Final clamp: `Math.round(Math.max(0.6, Math.min(1.2, factor)) × 1000)/1000`.
- Settlement integers: `quantityLb = max(1, round(acres × 10,000 × factor × yieldFactor))`; `valueCents = round(quantityLb × 90 × gradeFactor)` (no provisional haircut for cherry).

### Progression defects

- **No natural overload progression.** `establishBlock` seeds `cropLoadPct = 68` (line 454) and `thinFruit` is the only writer (line 605). Skipping a thin leaves 68, so the overload term is exactly `1`. Only a caller deliberately choosing >68 creates damage. (Finding F-06.)
- **Injury can fall for free across years.** `recordBlockWinterInjury` writes `frostInjuryPct: clamped` unconditionally (line 713); the same-year guard in `blockWinterInjuryPctForCold` (line 744) blocks a second stamp only within the injury year. A milder frost in a later year overwrites a larger prior injury with no paid prune. (Finding F-04.)
- **No stand death.** Even injury 100 + disease 100 leaves the factor at the 0.6 floor and the block bearing; only `removeBlock` ends it. (Finding F-09.)
- **No chill progression.** `chillHours: 1000` has no engine reader; low-chill winters do not delay bearing or lower the factor. (Finding F-07.)

### Positive / negative regression pair

- **Positive:** a bearing block with no prune and load 100 yields `factor = 0.6` (clamped), grade `sample`, zero cash at sale, and one paid 2,500¢ disposal exit; a full-care block yields `factor ∈ [0.889, 0.917]`, grade `US No. 1`.
- **Negative:** a bearing block with prune in the current dormant season and load 68 never receives the ×0.85 or overload term; a juvenile block (age <5) is rejected `NOT_BEARING` before any factor is settled. A biennial penalty never fires on a single history entry or on advisory/skipped entries.
