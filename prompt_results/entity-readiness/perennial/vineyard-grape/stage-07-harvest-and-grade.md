# Stage 7 — Harvest and grade

## Scope

Verify `harvestBlock` applies the grade thresholds ≥0.85 `US No. 1` / ≥0.7
`US No. 2` / else `sample` with factors 1 / 0.85 / 0.65, mints a
`FRUIT-<fieldId>-<year>` lot, respects the age gate and does not double-harvest a
year; and that `recordBlockYield` bounds history to
`MAX_BLOCK_YIELD_HISTORY = 4` and stores the advisory flag.

## Evidence matrix

| Check | Result | Evidence class | Source symbol |
|---|---|---|---|
| Grade thresholds and factors | pass | source-verified | `harvestBlock` 1019-1026 (`0.85 / 0.7`; `1 / 0.85 / 0.65`) |
| Lot id `FRUIT-<fieldId>-<year>` | pass | source-verified | line 995 `const lotId = \`FRUIT-${fieldId}-${clock.yearIndex}\`` |
| Duplicate lot id refused | pass | source-verified | lines 996-998 `DUPLICATE_LOT` |
| Once-per-year harvest guard (field-level) | pass | source-verified | lines 979-981 `field.lastPerennialHarvestYearIndex === clock.yearIndex` → `ALREADY_HARVESTED` |
| Once-per-year also guarded on block history | pass | source-verified | lines 994-1001 revisit `block.yieldHistory` (non-advisory, non-skipped) |
| Age gate (stage 5) | pass | source-verified | 984-992 |
| `recordBlockYield` called on the harvest path | pass | source-verified | line 1027 `const recorded = recordBlockYield(state, fieldId, qualityFactor, clock)` |
| `MAX_BLOCK_YIELD_HISTORY = 4` enforced | pass | source-verified | 260; `recordBlockYield` 676-680 `.slice(-MAX_BLOCK_YIELD_HISTORY)` and `boundedYieldHistory` 890-923 |
| Advisory flag persisted | pass | source-verified | 674-678 (`...advisory ? { advisory: true } : {}`) |
| Score bounded 0..1 | pass | source-verified | line 673 `Math.min(1, Math.round(yieldScore*100)/100)`; invariants 584-596 |
| Skipped-year backfill excludes phantom mean | pass | source-verified | `backfillSkippedYears` (926-955), called at 1031-1045 |
| Lot carries engine-owned instant-sale basis | pass | source-verified | `FRUIT_INSTANT_SALE_BASIS` (1000-1016 lines), stamped line 1052 |

## Complete trace

| Layer | Trace |
|---|---|
| Public tool/action + schema | `harvest_perennial_block` (`tools/registry/perennial-blocks.ts:363-450`), phase `M/A/E`, required `fieldId|field_id`. |
| Registration | order 150.5; `REQUIRED_TOOL_ARGS` `harvest_perennial_block: [['fieldId','field_id']]` (`tools/registry.ts:610`). |
| Availability predicate | phase `M/A/E` only; owner-hour gate `harvest = 3`; frost gate `frostHarvestGateForField` before engine call. |
| Handler | passes `context.seed`; maps `DUPLICATE_LOT` → `PRECONDITION_FAILED`; charges owner hours on success. |
| Engine mutation | `harvestBlock`: computes `qualityFactor`/`quantityLb`/`grade`, records yield + skipped backfill, sets `field.lastPerennialHarvestYearIndex`, appends the `inventory` lot. |
| Scheduler / Night | None (synchronous). |
| Persisted state + invariants | `inventory[]` lot, `field.perennialBlock.yieldHistory` (bounded), `field.lastPerennialHarvestYearIndex`. Validated by `invariants-extra.ts:582-600`. |
| Observation / alert | `perennialBlockAlerts` emits `perennial:harvest:<fieldId>` for a bearing block with no harvest after `thinEndDay` (lines 1968-1992). |
| Ledger / NAV settlement | No cash at harvest; the lot carries `valueCents` (inventory NAV). |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#harvestBlock`, `#recordBlockYield`, `#MAX_BLOCK_YIELD_HISTORY`, `#boundedYieldHistory`, `#backfillSkippedYears`. |
| Evidence class | source-verified |

## Lot math (source-verified)

- `quantityLb = max(1, round(acres × 8,000 × qualityFactor × trainingSystemYieldFactor))`.
- `unhaircutValueCents = round(quantityLb × 80 × gradeFactor)`.
- Grape is not `FAST_BEARING_PERENNIAL_PROVISIONAL.cropId` (`strawberry`), so no
  provisional haircut applies and no provisional fields are stamped on the lot.
- `FRUIT_INSTANT_SALE_BASIS = { saleBasis: 'instant-sale', holdingWindow: 'none',
  holdingTimeDiscountCents: 0 }`.

## Verdict

**Partially functional in-year** — the harvest mechanics are complete and
source-verified, but for `grape` nothing can be harvested in a 365-day run
(stage 5). Multi-year behaviour is source-verified and not runtime-probed.
