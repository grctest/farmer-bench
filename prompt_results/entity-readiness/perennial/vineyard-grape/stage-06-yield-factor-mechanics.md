# Stage 6 — Yield factor mechanics

Result: **fully functional** (source-verified). Gates E/R/X/F/O/S/P pass for the
factor itself.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `get_field_status.perennialQualityFactor` and `perennialBlockView` (crop load, health, care stamps); no dedicated factor tool. | source-verified |
| Reachable | Pure function of block + clock + seed; called by `harvestBlock`, `agronomy.ts` and the field-status projection. | source-verified |
| Executed | `harvestBlock:1004` calls it for quantity and grade; `agronomy.ts:1845` calls it inside the field quality product (only fields that also carry a stand; `plant_field` refuses block fields). | source-verified (dispatcher not probed) |
| Effective | Quantity, grade, refusal/quality all derive from the persisted factor; no caller-supplied factor is accepted. | source-verified |
| Observable | Factor exposed as advisory companion to the block view. | source-verified |
| Settled/durable | All inputs (`lastPruneSeasonStartYear`, `frostInjuryPct`, `diseasePressurePct`, `cropLoadPct`, `yieldHistory`) are persisted block fields. | source-verified |
| Repeatable | Noise is stream-addressed by `(yearIndex, phase 'night', stream 'perennial', field.id)` through `rngPhaseCoordinate`/`uniform`. | source-verified |

## Complete trace

- **Authority.** `engine/perennial-blocks.ts#perennialBlockFactor` (`:1466-1515`):
  - no block / unknown profile → exactly `1`;
  - `age = max(1, yearIndex − establishedYearIndex + 1)`;
  - base `0.25 + age / (bearingAgeYears × 1.5)` → grape bearing age 3 gives
    `0.9167` at first bearing;
  - unpruned care season → `×0.85` (`:1477-1483`);
  - overload → `× (1 − min(0.25, (load − target) × 0.005))` (`:1484-1487`);
  - persisted frost injury → `× (1 − min(0.5, frostInjuryPct/100))` (`:1490-1493`);
  - persisted disease → `× perennialBlockHealthFactor(blockStandHealth01())`
    (`:1496`);
  - biennial → `×(1 − 0.07)` only when `history.length >= 2` and
    `last > mean`, where history filters `advisory !== true && skipped !== true`
    (`:1497-1505`);
  - noise `×(0.97 + noise × 0.03)` (`:1506-1513`);
  - clamp `[0.6, 1.2]`, `Math.round(… × 1000)/1000` (`:1514`).
- **Consumers.** `harvestBlock:1004,1008-1027` (quantity/grade/value),
  `agronomy.ts:1845` (field physical-quality product), and
  `perennialQualityFactorForField` (`:1611-1618`) via
  `tools/registry/observability.ts:582-586`. The docs' claim that a pure block
  has no `CropStand` and cannot be reached by agronomy holds in practice because
  `establishBlock` refuses an occupied field and `plant_field` refuses a block
  field (`tools/registry/field-work.ts:309-318`).
- **History bounds.** `#recordBlockYield` (`:648-688`) rejects non-finite/<0,
  ignores duplicate-year same-kind records, clamps `score` to ≤1, keeps
  `advisory` flags and slices to `MAX_BLOCK_YIELD_HISTORY = 4` (`:261`).
  `backfillSkippedYears`/`boundedYieldHistory` (`:906-959`) add skipped markers
  without evicting the newest real harvest.
- **Validation.** The registry rejects `yieldScore` outside finite [0,1]
  (`tools/registry/perennial-blocks.ts:478-489`) and the engine clamps the
  persisted factor — the prior P-01/P-02 resolution (source-verified).
- **Invariants.** History length ≤4 and score finite 0..1
  (`invariants-extra.ts:539-543`).

## Defects affecting this stage

PG-10 (Low): `recordBlockDiseasePressure` and `recordBlockSkippedYear` are
exported but have no live caller; skipped markers are written internally by
`backfillSkippedYears`. PG-16 (Low): the prune injury stamp suppresses later
cold re-stamping. Neither changes the formula above.

## Regressions

- Positive (not run): a grape block at bearing age with no prune has a factor
  ≈0.78 (0.9167×0.85, before noise) and grades US No. 2; a pruned block grades
  US No. 1.
- Negative (not run): a caller-supplied `yieldScore=5` in `record_block_yield`
  is rejected with `PRECONDITION_FAILED` and no history write; no block field
  accepts a caller factor.
