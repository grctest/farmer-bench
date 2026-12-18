# Stage 7 — Harvest and grade

**Result: fully implemented; not reachable for `apple` inside a 365-day run (PA-01).** Evidence class: **source-verified** for implementation; **source-derived arithmetic** for the impossibility; no runtime probe.

Gate summary: Exposed pass · Reachable pass for the rejection (`NOT_BEARING`), not for a successful apple harvest · Executed pass (implementation) · Effective pass when reached · Observable pass · Settled pass (no lot/cash on rejection) · Repeatable pass at code level.

## Evidence matrix

| Dimension | Current source / exact symbol | Evidence class | Notes |
|---|---|---|---|
| Public tool / action + schema | `harvest_perennial_block` (`tools/registry/perennial-blocks.ts:358-421`), `M/A/E`, closed schema `fieldId`/`field_id` + `dry_run`; seed from `context.seed` | source-verified | Single entry |
| Registration / availability | Phase `M/A/E`; no prereq | source-verified | — |
| Handler | Owner-hour gate (3h), calls `harvestBlock(state, fieldId, state.clock, seed)`; `DUPLICATE_LOT → PRECONDITION_FAILED` with `reason` for agent clarity | source-verified | Rejection returns original state |
| Engine mutation | `engine/perennial-blocks.ts#harvestBlock` (`:962-1118`) | source-verified | Mints lot only after all gates pass |
| Scheduler / Night caller | Synchronous; no work order | source-verified | — |
| Persisted state / invariants | `lastPerennialHarvestYearIndex` on field, `yieldHistory` real record, lot `FRUIT-<fieldId>-<year>`, `fruitSaleBasis: FRUIT_INSTANT_SALE_BASIS`; invariant bounds history | source-verified | — |
| Observation / alert | `perennial:harvest:<fieldId>` alert for a bearing block with no harvest after thinning; `nextTool`/`nextHarvestYearIndex` in block view | source-verified | — |
| Ledger / NAV settlement | No ledger post at harvest; lot carries book `valueCents`; NAV inventory bucket consumes it once sold via `sell_perennial_fruit` | source-verified | No cash minted at harvest |
| Exact source symbols | `engine/perennial-blocks.ts#harvestBlock`, `#perennialBlockFactor`, `#recordBlockYield`, `#backfillSkippedYears`, `#FRUIT_INSTANT_SALE_BASIS` | source-verified | — |

## Complete trace

After the gates in stage 5 pass, `harvestBlock`:

- `lotId = FRUIT-<fieldId>-<clock.yearIndex>`; rejects `DUPLICATE_LOT` if that id already exists.
- `qualityFactor = perennialBlockFactor(field, clock, seed)`; `yieldFactor = TRAINING_SYSTEM_FACTORS[block.trainingSystem].yieldFactor`.
- `quantityLb = max(1, round(acres × yieldLbPerAcreAtBearing × qualityFactor × yieldFactor))` — apple: 20,000 lb/ac at bearing.
- **Grade thresholds** (line 1017–1024): `qualityFactor >= 0.85 → 'US No. 1'`, `>= 0.7 → 'US No. 2'`, else `'sample'`; `gradeFactor` 1 / 0.85 / 0.65 respectively.
- `unhaircutValueCents = round(quantityLb × priceCentsPerLb × gradeFactor)` (apple 45¢/lb). Provisional haircut applies only to strawberry (`FAST_BEARING_PERENNIAL_PROVISIONAL`), never apple.
- `recordBlockYield(state, fieldId, qualityFactor, clock)` stores a real, non-advisory, bounded (≤4) annual record; `backfillSkippedYears` marks bearing years with no harvest as `skipped` so the biennial mean is not phantom-filled.
- Lot is stamped `productId: block.cropId`, `unit: 'lb'`, `grade`, `fruitSaleBasis: FRUIT_INSTANT_SALE_BASIS`; field gets `lastPerennialHarvestYearIndex = clock.yearIndex`.
- Return data includes `lotId`, `quantityLb`, `grade`, `qualityFactor`, `saleRedirect: ['sell_perennial_fruit']` and the instant-sale basis.

No double-harvest: field-level `lastPerennialHarvestYearIndex` and the non-advisory/non-skipped `yieldHistory` entry for the year both block a second call, and the lot id is unique per field-year.

## Apple reachability

Apple's first bearing year index is `establishedYearIndex + 4 − 1 = 3`, outside the 1-crop-year scored horizon. Therefore a successful apple harvest cannot occur in a scored run and the grade/lot path above remains source-verified implementation only. The provisional strawberry path is the in-horizon analogue and is explicitly tagged unverified.

## Failure / recovery

`NOT_BEARING`, `ALREADY_HARVESTED`, `DUPLICATE_LOT` (published as `PRECONDITION_FAILED` with `reason`), `UNKNOWN_FIELD`, `NO_PERENNIAL_BLOCK`, `UNKNOWN_PRODUCT`, `OWNER_HOURS_EXCEEDED`; all non-destructive. Low grade produces a `sample` lot that no sale outlet cashes — disposal is the priced exit (stage 8).
