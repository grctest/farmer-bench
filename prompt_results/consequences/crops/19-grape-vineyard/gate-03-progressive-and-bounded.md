# Gate 3 — Progressive and bounded

**Verdict: Partial.** The quality factor is bounded and multi-term, but two of the intended progressive terms do not progress without an agent action (thinning is a no-op at the default load; disease and chill never move). Evidence class: **source-verified**; runtime not probed.

## Trace tuple

| Tuple item | Source |
|---|---|
| Public tool / action + schema | `thin_perennial_fruit {cropLoadPct}` 0–100; `prune_perennial_block`; `harvest_perennial_block`; `record_block_yield {yieldScore}` 0–1 (advisory) |
| Registration / availability predicate | registry 146.7 / 146.8 / 150.5 / 150.6; `M/A/E`; owner-hour and `INSUFFICIENT_FUNDS` gates |
| Handler | `thinFruit` (565) validates `Number.isFinite`, `0 <= cropLoadPct <= 100`; `harvestBlock` (961) |
| Engine mutation | `perennialBlockFactor` (1465) `age`, `lastPruneSeasonStartYear`, `cropLoadPct`, `frostInjuryPct`, `diseasePressurePct`, `yieldHistory`; `blockStandHealth01` (779); `perennialBlockHealthFactor` (`crop-quality.ts:2775`) |
| Scheduler / Night caller | Night `winterInjuryStampedField` writes frost; `agronomy.ts:1880` multiplies `perennialBlockFactor` for annual stands (a block-only field has no stand, so the block factor is consumed only at `harvestBlock` / `perennialQualityFactorForField`) |
| Persisted state | `cropLoadPct`, `yieldHistory` (≤4), `lastPruneSeasonStartYear`, `frostInjuryPct`, `diseasePressurePct`, `establishedYearIndex` |
| Observation / alert | `perennialBlockView.standHealthPct`, `.frostInjuryPct`, `.diseasePressurePct`, `.cropLoadPct`, `.targetCropLoadPct`, `.biennialStrengthPct`, `.bearsWithinHorizon` |
| Recovery action | paid prune clears frost injury; removal + replant is the disease exit; `thin` in-window resets load only once per year |
| Buyer / disposal gate | grade from `perennialBlockFactor`: `>=0.85` US No.1; `>=0.7` US No.2; else `sample` → `FRUIT_QUALITY_REFUSAL_CODE` |
| Ledger / NAV settlement | factor changes `quantityLb` and `grade` → lot `valueCents`; no ledger line at factor time |
| Evidence | source-verified |

## Exact `perennialBlockFactor` arithmetic (`perennial-blocks.ts:1465-1508`)

```
factor = 0.25 + age / (bearingAgeYears * 1.5)          age = max(1, yearIndex - establishedYearIndex + 1)
if lastPruneSeasonStartYear != careSeasonStartYear:    factor *= 0.85
if load > 70:                                          factor *= 1 - min(0.25, (load - 70) * 0.005)
if frostInjuryPct > 0:                                 factor *= 1 - min(0.5, frostInjuryPct / 100)
factor *= perennialBlockHealthFactor(standHealth01)    = 0.85 + 0.15 * (1 - diseasePct/100)
if real history length >= 2 and last > mean(last, ...): factor *= 1 - 0.07
factor *= 0.97 + uniform(seed, 'agronomy.yield_noise', day, phase, 0) * 0.03
return round(clamp(factor, 0.6, 1.2) * 1000) / 1000
```

`careSeasonStartYear` (line 376): for the wrap window 345–60, a day ≥345 belongs to this year's season and any earlier day (e.g. harvest day 200) to the season opened last year; a prune on day 350 of year N or day 50 of year N+1 both cover the season with id `N`. A prune in year N does not carry past the year N+1 dormant season.

### Worked values (grape, `open_center` yield factor 1.0, 10 acres, no noise)

| Case | factor | quantityLb = round(10×8000×factor) | grade / gradeFactor | valueCents |
|---|---|---|---|---|
| age 1 (juvenile) | 0.25 + 1/4.5 = 0.472 | n/a (`NOT_BEARING`) | — | — |
| age 2 (juvenile) | 0.25 + 2/4.5 = 0.694 | n/a (`NOT_BEARING`) | — | — |
| age 3, pruned, load 70 | 0.917 | 73,360 | US No.1 / 1.0 | 73,360 × 80 = 5,868,800 |
| age 3, prune missed | 0.917 × 0.85 = 0.779 | 62,320 | US No.2 / 0.85 | 62,320 × 80 × 0.85 = 4,237,760 |
| age 3, prune missed + load 100 | 0.779 × 0.85 = 0.662 | 52,960 | sample / 0.65 (refused) | 52,960 × 80 × 0.65 = 2,753,920 (unrealisable) |
| age 3, prune missed + load 100 + frost 50% | 0.331 → clamp 0.6 | 48,000 | sample (refused) | 48,000 × 80 × 0.65 = 2,496,000 (unrealisable) |
| age 4, pruned | 0.25 + 4/4.5 = 1.139 | 91,120 | US No.1 | 7,289,600 |
| age 5+ | 1.361 → clamp 1.2 | 96,000 | US No.1 | 7,680,000 |

Training factors multiply the yield only at harvest (not the factor): `pergola` ×1.15 (e.g. 73,360→84,364 lb) and `pergola` cost ×1.18 at establishment; `spur_pruned` ×0.96 / ×0.92; `vertical_shoot` ×1.08 / ×1.05. Both are consumed (`harvestBlock:1001-1006`; `perennialBlockValueCents:283-290`).

## Progressive-term verdicts

| Term | Progresses without agent action? | Bound |
|---|---|---|
| age → factor | Yes (yearIndex) | clamp 0.6–1.2 |
| unpruned | Yes (time passes out of window) | ×0.85 |
| overload | **No** — `establishBlock` sets `cropLoadPct = targetCropLoadPct` (70) and nothing raises it; only a caller-supplied `thin` above 70 creates the penalty (F3) | validated 0–100 → max ×0.85; the `min(0.25, …)` cap is unreachable (max 30×0.005 = 0.15) |
| frost injury | Yes via Night when a night is below season hardiness | ×0.5 floor; cleared only by paid prune |
| disease pressure | **No** — `recordBlockDiseasePressure` has no caller; only replant succession writes it (F5) | health factor floor 0.85 |
| biennial | Yes once ≥2 real harvest records exist | ×0.93 |
| chill hours | **No** — 700 h published and displayed, never consumed by the factor (F14) | none |
| noise | seed-dependent | 0.97–1.0 |

## Gate verdict

- Progressive and bounded: **Partial** — the factor is deterministic and clamped, but the overload and disease terms only progress if the caller injects them, and chill never affects quality.

