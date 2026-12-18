# Gate 03 — Progressive and bounded

Verdict: **Partial** (0.6–1.2 clamp, integer lot quantity, age/unpruned/overload/biennial/frost/disease terms all present; overload's published 0.25 cap can never bind; advisory records can evict real history).

Evidence: source-verified arithmetic, no runtime probe.

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action | `thin_perennial_fruit` (load), `prune_perennial_block` (clears unpruned/frost), `record_block_yield` (advisory), `harvest_perennial_block` (settles factor). |
| Engine symbol | `perennialBlockFactor` (`perennial-blocks.ts:1466-1515`), `TRAINING_SYSTEM_FACTORS` (242-252), `boundedYieldHistory` (906-925), `recordBlockYield` (648-688). |
| Persisted state | `cropLoadPct`, `yieldHistory` (≤4), `frostInjuryPct`, `diseasePressurePct`, care season/year stamps. |
| Observation / alert | `perennialBlockView` factor readout (`perennialQualityFactorForField`, 1611-1618), prune/thin/frost/disease/harvest alerts. |
| Recovery / buyer / disposal | Paid prune/thin bounded; harvest grade from factor; disposal for refused grade. |
| Ledger / NAV | Factor drives lot quantity/value (`harvestBlock:1008-1027`) and therefore sale cash and NAV inventory. |
| Evidence class | source-verified. |

## Exact arithmetic (1-acre `grape`, `open_center`, established year 0)

- Age term: `age = max(1, yearIndex − establishedYearIndex + 1)`, `factor = 0.25 + age / (bearingAgeYears × 1.5) = 0.25 + 3/4.5 = 0.9167` at age 3 (1475-1476).
- Unpruned: if `lastPruneSeasonStartYear ≠ careSeasonStartYear(...)`, `factor ×= 0.85` (1477-1483). Missed prune at bearing ⇒ `0.9167 × 0.85 = 0.7792` before noise. This persists to every harvest in the missed season.
- Overload: `load > 70` ⇒ `factor ×= 1 − min(0.25, (load−70) × 0.005)` (1484-1487). At the tool's maximum `load = 100`, penalty is `1 − 0.15 = 0.85`; **the published 0.25 cap is unreachable** because load is validated ≤100. At `load = 100` with prune done: `0.9167 × 0.85 = 0.7792`.
- Frost: `frostInjuryPct > 0` ⇒ `factor ×= 1 − min(0.5, frostInjuryPct/100)` (1490-1493). A −5 °C Night gives deficit 3 °C × 25 = 75% injury (`FROST_INJURY_PCT_PER_DEGREE_C = 25`, 724; clamp 747-750) ⇒ `×0.5`.
- Disease: `factor ×= perennialBlockHealthFactor(blockStandHealth01(block))` (1496). `blockStandHealth01 = 1 − disease/100`; `perennialBlockHealthFactor` maps health to 0.85..1 (`crop-quality.ts:2591-2597`). At disease 50 ⇒ health 0.5 ⇒ factor ×0.925. **No live writer exists** for `diseasePressurePct` (gap).
- Biennial: non-advisory, non-skipped history length ≥2 and `last > mean` ⇒ `factor ×= 1 − 0.07 = 0.93` (1497-1505). With `[0.6, 0.9]` last 0.9 > mean 0.75 ⇒ ×0.93. Advisory and skipped entries are filtered at 1497-1499.
- Noise: `factor ×= 0.97 + uniform(...) × 0.03` ∈ [0.97,1.0) (1506-1513), deterministic per seed/day/phase/field id.
- Clamp/settlement: `Math.round(max(0.6, min(1.2, factor)) × 1000) / 1000` (1514). `quantityLb = max(1, round(acres × 8000 × factor × trainingYieldFactor))` (1008-1016) — integer pounds. Grade: ≥0.85 US No. 1 (×1.0), ≥0.7 US No. 2 (×0.85), else `sample` (×0.65) (1017-1024).

Example: bearing year, prune done, load 70, no frost/disease/biennial, seed noise n≈0.5 ⇒ `0.9167 × 0.985 ≈ 0.903` → US No. 1, quantity ≈ 7,224 lb, value ≈ 577,920¢. Miss prune ⇒ `0.7792 × 0.985 ≈ 0.767` → US No. 2 (0.85 grade factor), quantity ≈ 6,140 lb, value ≈ 417,520¢; ~160,400¢ of value destroyed and the state persists.

## Bound checks

- `factor` never leaves 0.6–1.2; there is no arbitrary reset. Care stamps are keyed to a season start year (`careSeasonStartYear`, 366-374; `lastPruneSeasonStartYear`, 376-395) so a wrap window (345–60) is one season and a second prune in the same season is refused (`pruneBlock:527-535`). Thin is once per `clock.yearIndex` (585-587).
- `yieldHistory` is trimmed with `.slice(-MAX_BLOCK_YIELD_HISTORY)` (684), `MAX_BLOCK_YIELD_HISTORY = 4` (261). `boundedYieldHistory` (906-925) prefers dropping skipped markers and is used only by `backfillSkippedYears` (949). **Defect F5:** `recordBlockYield` appends advisory records and slices oldest-first, so an advisory observation can evict a real harvest record and change the biennial mean/penalty, contradicting the tool description (`registry:449`). Fix: use `boundedYieldHistory` in `recordBlockYield` or store advisories in a separate field the factor never reads.
- **Defect F19 (Low):** a strictly improving history has `last > mean` and is penalized ×0.93 every year; the biennial term has no alternation test.

## Regressions

- **Positive:** seed history `[0.6, 0.9]`, bearing year, no prune → factor carries both ×0.85 and ×0.93; one lot at grade US No. 2 or sample, value bounded; paid prune next season removes only the ×0.85 term, history penalty remains.
- **Negative:** skip prune and over-thin to 100 in a bearing year → both ×0.85 terms apply and persist to harvest; a repeated prune in the same wrap season → `PRECONDITION_FAILED`; an advisory `record_block_yield {yieldScore:0.5}` on a full 4-record real history → current code drops the oldest real record and changes the factor (regression to fix).
