# Stage 07 - Harvest and grade

Verdict: **Partially functional**. Harvest, grading, lot minting, history recording and skipped-year backfill are implemented and bounded, but the provider-facing schema for `harvest_perennial_block` omits `field_id` (H-01), and quality is applied to both quantity and grade price without documentation (L-07). The bearing gate makes this stage unreachable for apple inside a 365-day run.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | fail (schema) | `harvest_perennial_block` is registered once (`registry/perennial-blocks.ts:337`) but declares no `inputSchema` (`:334-374`); the generated fallback drops `field_id` because the description never names a field (see H-01). |
| Reachable | pass (age-gated) | Requires a bearing block; apple bearing age 4 (`perennial-blocks.ts:986-987`, `:122`). |
| Executed | pass | `harvestBlock` (`:968-1124`) checks field-level once-per-year (`:983-985`), age (`:986-993`), block history (`:996-1005`), lot-id uniqueness (`:1006-1009`), then computes and mints. |
| Effective | pass | Grade thresholds `>= 0.85` US No. 1, `>= 0.7` US No. 2, else `sample`, with factors 1/0.85/0.65 (`:1023-1030`); value is `quantityLb * priceCentsPerLb * gradeFactor` (`:1031-1033`). |
| Observable | pass | Result reports `lotId`, `quantityLb`, `valueCents`, `grade`, `qualityFactor`, `trainingSystemYieldFactor`, instant-sale basis and `saleRedirect: ['sell_perennial_fruit']` (`:1101-1112`). |
| Settled | pass | Inventory gains one `FRUIT-<fieldId>-<year>` lot (`:1006`, `:1070-1086`, `:1099`); `recordBlockYield` persists the bounded observation (`:1034`, `:649-689`); field harvest year is stamped (`:1087-1094`). |
| Repeatable | pass | Field-level and lot-id guards survive block removal (`field-state` augmentation `:79-91`; `:983-985`, `:1006-1009`). |

## Trace

- Tool: `harvest_perennial_block` (`registry/perennial-blocks.ts:337`), order 150.5 (`:335`), phase `M/A/E`.
- Schema: none; generated fallback (`tools/registry.ts:390-421`) with shared keys (`input-schema-fallbacks.ts:1411-1430`). H-01.
- Handler: reads `fieldId`/`field_id` (`registry/perennial-blocks.ts:345`), capacity gate (`:346-347`), calls `harvestBlock` with `context.seed` or `'farmbench'` (`:348-353`), charges owner hours on success (`:355-358`), and maps `DUPLICATE_LOT` to `PRECONDITION_FAILED` (`:361-369`).
- Engine: `harvestBlock` (`perennial-blocks.ts:968-1124`).
- Factor: `perennialBlockFactor` (`:1010`); training yield factor (`:1011-1013`).
- Quantity: `max(1, round(acres * yieldLbPerAcreAtBearing * qualityFactor * trainingYieldFactor))` (`:1014-1022`).
- Grade/value/lot: `:1023-1086`.
- History: `recordBlockYield` (`:1034`); skipped-year backfill `backfillSkippedYears` (`:938-965`) invoked at `:1038-1059`; bound `MAX_BLOCK_YIELD_HISTORY = 4` (`:262`).
- Provisional path (strawberry only): `FAST_BEARING_PERENNIAL_PROVISIONAL` (`:207-214`, `:1060-1069`) with a 50% haircut read from the source register (`:218-232`); apple is not provisional.
- Invariants: bounded history and score 0..1 (`invariants-extra.ts:513-529`).

## Findings

- **H-01** (High): provider schema omits `field_id` for harvest (and prune/remove/record). See `findings-and-fixes.md#H-01`.
- **L-07** (Low): quality scales both quantity and grade price. See `findings-and-fixes.md#L-07`.

## Not verified

- Any actual apple harvest: impossible in a 365-day run by the bearing gate; **runtime not re-probed**.
- Exact minted quantity/value on a seed: source arithmetic only.
