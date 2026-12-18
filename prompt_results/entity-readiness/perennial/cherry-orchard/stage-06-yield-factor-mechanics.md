# Stage 6 — Yield factor mechanics

**Result: fully functional. Gates:** Exposed ✓ · Reachable ✓ · Executed ✓ ·
Effective ✓ · Observable ✓ · Settled/durable ✓ · Repeatable ✓.

**Evidence class:** source-verified throughout (no runtime probe).

## Evidence matrix

| Material claim | Source symbol / evidence | Class | Result |
|---|---|---|---|
| Juvenile base term | `perennialBlockFactor`: `age = max(1, yearIndex − establishedYearIndex + 1)`; `factor = 0.25 + age / (bearingAgeYears × 1.5)` | source-verified | pass |
| Unpruned ×0.85 | current care-season mismatch applies `factor *= 0.85` | source-verified | pass |
| Overload haircut | `load > target` → `factor *= 1 − min(0.25, (load − target) × 0.005)` | source-verified | pass |
| Biennial ×0.9 only on non-advisory history | history filtered by `advisory !== true && skipped !== true`; if `last > mean` and `biennialStrength > 0`, `factor *= 1 − 0.1` for cherry | source-verified | pass |
| Noise ×(0.97 + noise×0.03) | `uniform(seed, 'agronomy.yield_noise', clock.day, rngPhaseCoordinate(year, 'night', 'perennial', field.id), 0)`; dispatcher always supplies `run.seed` | source-verified | pass |
| Clamp [0.6, 1.2] and 1e-3 rounding | `round(max(0.6, min(1.2, factor)) * 1000) / 1000` | source-verified | pass |
| Every term reaches settlement | `harvestBlock` uses the factor for `quantityLb` and grade; `agronomy.ts:1845` multiplies the same factor into field physical quality; `observability.ts:582` exposes it via `perennialQualityFactorForField` | source-verified | pass |
| State persisted, bounded history | care/load/injury/disease fields on `block`; `recordBlockYield` appends bounded real scores; `MAX_BLOCK_YIELD_HISTORY = 4`; advisory/skipped markers do not enter the mean | source-verified | pass |

## Complete trace

- **Public tool / exact schema:** no mutation tool exposes individual factor
  terms. The factor is driven through `prune_perennial_block`,
  `thin_perennial_fruit`, `record_block_yield` (advisory) and the winter-injury
  Night path. `get_field_status` exposes
  `perennialQualityFactor: perennialQualityFactorForField(state, field, context?.seed)`.
- **Registration and availability:** factor helpers are engine functions, not
  registered tools; the driving tools are the single entries audited in stages
  3–4.
- **Handler:** harvest invoke passes `context.seed` into `harvestBlock`; the
  dispatcher sets `toolContext.seed = session.run.seed`
  (`runner/dispatcher.ts:1543`), so harvest noise and the field-status read use
  the same seed.
- **Engine mutation:** `perennialBlockFactor` is pure; persisted contributors
  are `block.cropLoadPct`, `lastPruneSeasonStartYear`, `frostInjuryPct`,
  `diseasePressurePct`, and `yieldHistory` (bounded to four by
  `#recordBlockYield`, `#boundedYieldHistory`, `#backfillSkippedYears`).
- **Scheduler / Night caller:** `agronomy.ts#createAgronomySystem` calls the
  factor at line 1845 for stands on fields carrying a block; a pure block has
  no annual stand, so `harvestBlock` is its settlement consumer
  (`crops.md#Orchard and perennial husbandry` documents this split). Night
  weather stamping writes the injury term the paid prune clears.
- **Persisted state and invariants:** `invariants-extra.ts:530-546` bounds
  `cropLoadPct` 0–100 and each `yieldHistory.score` to 0..1 with
  `length <= MAX_BLOCK_YIELD_HISTORY`.
- **Observation / alert:** `perennialBlockView` publishes crop load, target
  load and stand health; frost/disease alerts name the recovery tool;
  `get_field_status` publishes the factor.
- **Ledger / NAV settlement:** the factor changes harvest quantity and grade
  (stage 7), which changes lot book value and eventual sale cash (stage 8); no
  direct posting by the factor itself.
- **Exact source symbols:** `perennial-blocks.ts#perennialBlockFactor`,
  `#recordBlockYield`, `#boundedYieldHistory`, `#backfillSkippedYears`,
  `#recordBlockSkippedYear`, `#MAX_BLOCK_YIELD_HISTORY`,
  `#blockStandHealth01`, `#FROST_INJURY_PCT_PER_DEGREE_C`,
  `#perennialQualityFactorForField`;
  `engine/agronomy.ts:1845`.

## Notes

No finding. The prompt's "every term is consumed in `agronomy.ts`" expectation
is met for the agronomy call site, but the authoritative consumer for a pure
block is `harvestBlock`; both call the same pure helper with the same seeded
noise, so the two cannot drift. The strawberry provisional tag
(`FAST_BEARING_PERENNIAL_PROVISIONAL`) is out of scope and is not a cherry yield
term.
