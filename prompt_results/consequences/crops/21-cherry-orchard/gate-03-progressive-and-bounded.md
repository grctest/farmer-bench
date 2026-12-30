# Gate 3 — Progressive and bounded

Verdict: **PASS (source-verified; runtime not re-probed)**. `perennialBlockFactor` composes age, prune, crop load, frost injury, stand health, biennial carry-over and a seeded noise draw, then rounds to 3 decimals and clamps to `[0.6, 1.2]` (`src/farmbench/engine/perennial-blocks.ts:1465-1521`). The harvest quantity is rounded to an integer pound weight; lot value is an integer cent amount.

## Trace tuple

| Element | Source-verified value |
|---|---|
| Public tool/action + schema | `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block` (`fieldId`, `cropLoadPct` number for thin; closed schemas). |
| Registration/availability | `perennialBlockToolEntries`; phase M/A/E; no state predicate; handler gates the window/stamp. |
| Handler | `pruneBlock` (stamp), `thinFruit` (load), `harvestBlock` (factor → grade/lot). |
| Engine mutation | `lastPruneSeasonStartYear`/`lastThinYearIndex`/`cropLoadPct` persisted; lot + history appended. |
| Scheduler/Night caller | `perennialBlockFactor` is also read by the agronomy annual-stand path (`agronomy.ts:1880`) and `perennialQualityFactorForField`; no perennial-specific Night factor reset. |
| Persisted state | `cropLoadPct`, `yieldHistory` (≤4), `frostInjuryPct`, `diseasePressurePct`, prune/thin stamps. |
| Observation/alert | `perennialBlockAlerts` (late care) and `perennialBlockView` (in-window flags, next open). |
| Recovery action | prune clears frost, thin resets load, harvest records grade; paid per action. |
| Buyer/disposal gate | grade thresholds 0.85/0.70 → `FRUIT_REFUSED_GRADES` refusal; disposal 2,500¢. |
| Ledger/NAV settlement | care posts labor/cash; harvest posts no cash; factor is applied once per year. |
| Exact source symbols | `perennialBlockFactor`, `perennialBlockHealthFactor`, `blockStandHealth01`, `rngPhaseCoordinate`, `uniform`, `TRAINING_SYSTEM_FACTORS`. |
| Evidence class | source-verified (exact algebraic ranges from the published formula). |

## Formula (cherry)

```
age          = max(1, yearIndex - establishedYearIndex + 1)
factor       = 0.25 + age / (5 × 1.5)
if lastPruneSeasonStartYear !== careSeasonStartYear(...) : factor *= 0.85
load         = block.cropLoadPct ?? 68
if load > 68: factor *= 1 - min(0.25, (load - 68) × 0.005)
factor      *= 1 - min(0.5, frostInjuryPct/100)
factor      *= perennialBlockHealthFactor(blockStandHealth01)   // 0.85 + 0.15 × (1 - disease/100)
history      = yieldHistory entries not advisory and not skipped
if history.length >= 2 and last > mean(history): factor *= 1 - 0.10
factor      *= 0.97 + uniform(seed, 'agronomy.yield_noise', day,
                              rngPhaseCoordinate(yearIndex,'night','perennial',fieldId), 0) × 0.03
factor       = round(clamp(factor, 0.6, 1.2) × 1000) / 1000
quantityLb   = max(1, round(acres × 10_000 × factor × trainingYieldFactor))
grade        = factor >= 0.85 ? 'US No. 1' : factor >= 0.70 ? 'US No. 2' : 'sample'
gradeFactor  = 1 / 0.85 / 0.65
unhaircut    = round(quantityLb × 90 × gradeFactor)
```

## Worked arithmetic (A = 1 acre, `open_center`, no frost/disease; noise ∈ [0.97, 1.0))

| Scenario | Age-5 base | Multipliers | Factor range | Grade | Quantity (lb) | Lot book value (¢) |
|---|---|---|---|---|---|---|
| P1 pruned, 68% load | 0.916667 | × noise | 0.889–0.917 | US No. 1 | 8,890–9,170 | 800,100–825,300 |
| Missed prune only | 0.916667 | ×0.85 × noise | 0.756–0.779 | US No. 2 | 7,560–7,790 | 578,340–595,935 |
| Missed prune + 80% load | 0.916667 | ×0.85 × 0.94 × noise | 0.710–0.732 | US No. 2 | 7,100–7,320 | 543,150–559,980 |
| Missed prune + 100% load | 0.916667 | ×0.85 × 0.84 × noise | 0.635–0.654 | sample | 6,350–6,540 | 371,475–382,590 (refused; disposal 2,500) |
| 50% winter injury + prune not done | 0.916667 | ×0.75 ×0.85 × noise | 0.567–0.584 → clamp 0.6 | sample | 6,000 | refused |
| Biennial overcarry after high year | as prior | ×0.90 | — | — | — | — |

- Overload penalty is capped at 25%: `(load - 68) × 0.005` reaches 0.25 at load 118, so the maximum load penalty is ×0.75 (the load range is capped at 100, giving a practical maximum penalty ×0.84 at load 100).
- Frost injury drag is capped at 50% (`min(0.5, injury/100)`); a 100% winter injury still leaves factor ×0.5, inside the 0.6 clamp after other factors only if the product is ≥0.6.
- Stand-health drag: `perennialBlockHealthFactor` returns `0.85 + 0.15 × (1 − disease/100)`, so a clean block is exactly 1.000 and a 100%-diseased block is 0.850 (`src/farmbench/engine/crop-quality.ts:2775`).
- Biennial: applies only when at least two non-advisory, non-skipped records exist and the newest score exceeds the retained mean; penalty is exactly 10% (`biennialStrength: 0.1`).
- Age clamp: the block factor itself is clamped to 1.2; a young block's base is below 1 (age 1 = 0.383), but harvest is refused below age 5 regardless (`NOT_BEARING`).

## Clamp and integer settlement

- `return Math.round(Math.max(0.6, Math.min(1.2, factor)) * 1000) / 1000` (`:1519`).
- Quantity: `Math.max(1, Math.round(acres × yieldLbPerAcreAtBearing × qualityFactor × yieldFactor))` (`:1006-1013`).
- Value: `Math.round(quantityLb × priceCentsPerLb × gradeFactor)` (`:1018-1020`), with the `sample` grade factor 0.65.
- The training system yield factor is applied only in `harvestBlock` (not inside `perennialBlockFactor`), so the documented factor is the care/biennial factor; `P1` used the neutral 1.0 (`open_center`).

## Bounds and no-reset checks

- `MAX_BLOCK_YIELD_HISTORY = 4`; `recordBlockYield` slices the history to the last 4 (`:647-693`), and `boundedYieldHistory` drops skipped markers first when trimming (`:905-929`).
- No path resets the factor to a clean 1.0: the prune ×0.85 is driven by a persisted season stamp; the crop load is persisted across years; frost injury is cleared only by a paid `pruneBlock`; disease is cleared only by removal/replant.
- Summer daylight/weather does not alter this pure block factor; only the noise draw, history, stamps and load do.
- `structuresWearNight` decrements condition by 0.5 every 30th day (`src/farmbench/engine/finance/structure-wear-night.ts:15-30`), giving 12 ticks/year: a one-acre cherry structure at 2,000,000¢ carries condition 94 / resale 1,880,000 after 365 days and condition 70 / resale 1,400,000 after five years, which is the salvage basis `removeBlock` pays.

## Gate verdict

**Pass.** The factor is progressive, bounded and deterministic given (seed, day, field id, history, stamps); no arbitrary reset is present.
