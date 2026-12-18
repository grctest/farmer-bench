# Gate 3 — Progressive and bounded

**Verdict: Partially functional.** The factor arithmetic is correct, explicitly clamped
and bounded, and lot quantity/value are integers. Two exploitable/one-sided seams remain:
day-keyed yield noise (P10) and the absence of a biological fruit-set writer (P9).

## Exact factor chain — `perennialBlockFactor` (`perennial-blocks.ts:1466-1515`)

All multipliers apply in order; the result is rounded to 0.001 after a hard clamp.

1. **Age** `base = 0.25 + age/(bearingAgeYears*1.5)`, `age = max(1, yearIndex −
   establishedYearIndex + 1)`, peach `bearingAgeYears = 3`: age 1 → 0.4722, age 2 →
   0.6944, age 3 → 0.9167, age 4 → 1.1389, age 5 → 1.3611.
2. **Missed prune** `lastPruneSeasonStartYear(block, profile) !== pruneSeason` →
   `×0.85`. The season id is wrap-aware (`careSeasonStartYear:366-395`), so a day-355
   prune and a day-10 prune in the next calendar year are one season.
3. **Overload** if `load = cropLoadPct ?? 60 > 60`: `× (1 − min(0.25, (load−60)*0.005))`.
   Load 80 → ×0.90; load 100 → ×0.80. No reset outside `thinFruit`'s in-window call
   (`thinFruit:582-608`).
4. **Frost injury** `frostInjuryPct > 0` → `× (1 − min(0.5, injury/100))`.
5. **Stand health** `× perennialBlockHealthFactor(blockStandHealth01(block))`, where
   health = `1 − disease/100` and the published map is `0.85 + health*0.15` → a clean
   block is exactly 1, disease 50 → 0.925 (`crop-quality.ts:2591-2597`).
6. **Biennial** over `yieldHistory` filtered to `advisory !== true && skipped !== true`;
   when `history.length >= 2 && last > mean` → `× (1 − 0.12) = ×0.88`.
7. **Noise** `× (0.97 + noise*0.03)` from `uniform(seed,'agronomy.yield_noise',clock.day,
   phase,0)` with `phase = rngPhaseCoordinate(yearIndex,'night','perennial',field.id)`
   (`rng.ts:99-123`).
8. **Clamp/settle** `round(max(0.6, min(1.2, factor)) * 1000)/1000`.

## Illustrative bearing-year arithmetic (seed 1, noise midpoint 0.985; formula-derived, not runtime-probed)

| Care state | Product before clamp | Factor | Grade | Quantity / book value (40 ac) |
|---|---|---|---|---|
| Pruned, load 60, clean | 0.9167 × 0.985 = 0.9029 | 0.903 | US No. 1 | 541,800 lb × 50¢ = 27,090,000¢ |
| Pruned, load 80 | 0.9167 × 0.90 × 0.985 = 0.8126 | 0.813 | US No. 2 | 487,800 lb × 50¢ × 0.85 = 20,731,500¢ |
| Unpruned, load 60 | 0.9167 × 0.85 × 0.985 = 0.7673 | 0.767 | US No. 2 | 460,200 lb × 50¢ × 0.85 = 19,558,500¢ |
| Pruned, load 100 | 0.9167 × 0.80 × 0.985 = 0.7224 | 0.722 | US No. 2 | 433,200 lb × 50¢ × 0.85 = 18,411,000¢ |
| Unpruned + load 100 | 0.9167 × 0.85 × 0.80 × 0.985 = 0.6139 | 0.614 | sample (refused) | 368,400 lb; book 11,973,000¢ but no sale |
| Biennial off-year after a high year | 0.9029 × 0.88 = 0.7946 | 0.795 | US No. 2 | 477,000 lb × 50¢ × 0.85 = 20,272,500¢ |
| Age 5, all good | 1.3611 × 0.985 = 1.3407 → clamp | 1.200 | US No. 1 | 720,000 lb × 50¢ = 36,000,000¢ |

Integer settlement: `quantityLb = max(1, round(acres × 15,000 × factor × yieldFactor))`
(`harvestBlock:1008-1016`), `valueCents = round(quantityLb × 50 × gradeFactor)`
(`:1025-1027`), sale `priceCentsPerUnit = round(valueCents/quantity)` and
`revenueCents = lot.valueCents` with safe-integer/positive guards
(`sellPerennialFruitLot:1186-1197`). No arbitrary reset exists: only
`pruneBlock`/`thinFruit`/`harvestBlock` write care/load/history stamps, and the only
clearing of injury is the paid prune (`:543-560`).

## Boundedness of history and years

- `MAX_BLOCK_YIELD_HISTORY = 4`; `recordBlockYield` trims with `slice(-4)`;
  `boundedYieldHistory` drops skipped markers first before shifting real records
  (`:260-261,648-688,906-925`).
- Biennial mean uses only real, non-skipped entries (`:1497-1505`), so advisory
  inflation cannot change the factor; however advisory entries appended *after* a real
  one can evict it from the bounded list (**P7**).
- No caller can supply a bearing or yield override: `harvestBlock` takes only
  `(state, fieldId, clock, seed)` and `record_block_yield` forces `advisory = true`.

## defects

- **P10 (Medium)** — `clock.day` in the noise coordinate makes the settlement factor
  vary up to 3% by harvest day, publicly readable via `get_field_status`; harvest can
  be delayed to the best day at no cost.
- **P9 (Medium)** — a block is born at load 60 and no Night fruit-set writer raises it;
  skipping thin is free (no penalty), while thinning above target is pure downside.

**Technical support:** partially functional (factor engine is sound; observability and
fruit-set seams are not). **Economic:** penalties are progressive and bounded; the
day-timing oracle and free thin omission distort care economics.
