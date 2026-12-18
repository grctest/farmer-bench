# Stage 6 — Yield factor mechanics

**Result: fully functional.** All gates pass. Evidence class: **source-verified** (no runtime probe).

Gate summary: Exposed pass (factor via harvest/status reads) · Reachable pass · Executed pass · Effective pass · Observable pass (`perennialQualityFactorForField`) · Settled pass · Repeatable pass.

## Evidence matrix

| Dimension | Current source / exact symbol | Evidence class | Notes |
|---|---|---|---|
| Public tool / action + schema | `harvest_perennial_block`, `record_block_yield` (advisory, schema requires field id + finite `yieldScore` 0..1), `get_field_status` / `get_perennial_status` | source-verified | No caller can pass a factor |
| Registration / availability | `tools/registry.ts:89,159`; entries phase `M/A/E` / `*` | source-verified | — |
| Handler | `record_block_yield` rejects non-finite or `yieldScore<0 || >1` (`PRECONDITION_FAILED`), calls engine `recordBlockYield(..., advisory=true)` | source-verified | P-01 resolved |
| Engine mutation | `perennialBlockFactor` (`:1466-1515`) is pure; inputs persist on the block via `establishBlock`/`pruneBlock`/`thinFruit`/frost/disease/history writers | source-verified | — |
| Scheduler / Night caller | Factor recomputed at settlement, not cached; nightly structure wear and frost stamping update its persisted inputs | source-verified | — |
| Persisted state / invariants | `lastPrune*`, `cropLoadPct`, `frostInjuryPct`, `diseasePressurePct`, `yieldHistory` (advisory/skipped excluded from biennial mean); history ≤4, scores 0..1 | source-verified | `assertCropAnimalCareState` |
| Observation / alert | `perennialQualityFactorForField` (`:1611-1618`), `perennialBlockView.standHealthPct`/`diseasePressurePct`, frost/disease alerts | source-verified | Same factor, no parallel formula |
| Ledger / NAV settlement | `harvestBlock:1004` consumes the factor; affects quantity, grade and lot value | source-verified | Single settlement consumer for a pure block |
| Exact source symbols | `engine/perennial-blocks.ts#perennialBlockFactor`, `#recordBlockYield`, `#boundedYieldHistory`, `#backfillSkippedYears`, `#MAX_BLOCK_YIELD_HISTORY`, `#perennialQualityFactorForField`, `#blockStandHealth01` | source-verified | — |

## Complete term-by-term verification

`perennialBlockFactor(field, clock, seed)` returns exactly 1 when there is no block or no profile. With a block:

1. **Base** (line 1476): `0.25 + age / (bearingAgeYears × 1.5)`, `age = max(1, yearIndex − establishedYearIndex + 1)`. For year-1 apple: `0.25 + 1/6 ≈ 0.4167`.
2. **Prune** (1483): `× 0.85` when the care-season prune stamp is absent, using the same wrap-aware `careSeasonStartYear`/`lastPruneSeasonStartYear` as `pruneBlock`.
3. **Overload** (1484–1487): if `load > targetCropLoadPct (65)`, `× (1 − min(0.25, (load − 65) × 0.005))`.
4. **Frost injury** (1490–1493): `× (1 − min(0.5, frostInjuryPct/100))` from the persisted stamp written by `recordBlockWinterInjury`/`winterInjuryStampedField` and cleared by a paid prune.
5. **Disease** (1496): `× perennialBlockHealthFactor(blockStandHealth01(block))`, where health is `1 − diseasePressurePct/100`.
6. **Biennial** (1497–1505): filters `yieldHistory` to `advisory !== true && skipped !== true`; only if `biennialStrength > 0 && history.length >= 2` and `last > mean` does `× (1 − 0.18)` apply. Advisory observations and explicit skipped-year markers are excluded, so they cannot fabricate a biennial penalty.
7. **Noise** (1506–1513): `uniform(seed, 'agronomy.yield_noise', clock.day, rngPhaseCoordinate(yearIndex,'night','perennial',field.id), 0)`, `× (0.97 + noise × 0.03)`.
8. **Clamp/round** (1514): `round(max(0.6, min(1.2, factor)) × 1000)/1000`.

`recordBlockYield` (engine) rejects non-finite/negative scores, dedupes by `(year, advisory)` so an advisory note never consumes the real harvest slot, stores `min(1, round(score×100)/100)` and trims with `slice(-MAX_BLOCK_YIELD_HISTORY)` where `MAX_BLOCK_YIELD_HISTORY = 4`. `boundedYieldHistory`/`backfillSkippedYears` keep skipped markers from evicting the newest real harvest record at harvest time. The public `record_block_yield` tool passes `advisory=true`, and its description states it never changes biennial bearing.

Consumption: `harvestBlock:1004` calls `perennialBlockFactor` and uses the result for `quantityLb`, grade thresholds and `unhaircutValueCents`. `perennialQualityFactorForField` exposes the same factor to `get_field_status`. `agronomy.ts:1845` also calls `perennialBlockFactor` on `stampedField` inside the stand-bearing field pass; public tools cannot put an annual stand on an established block (establish rejects occupied fields), so no reachable double-application exists. The doc's "single settlement consumer" phrasing refers to pure blocks.

## Failure / recovery

Invalid advisory score → `PRECONDITION_FAILED` (no write). Duplicate same-year advisory → engine returns unchanged state, tool reports `PRECONDITION_FAILED`. All factor inputs are engine-owned; no caller route sets a factor or a biennial flag.
