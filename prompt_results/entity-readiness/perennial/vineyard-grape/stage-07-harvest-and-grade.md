# Stage 7 — Harvest and grade

Result: **not reachable inside a 365-day grape run** (source-derived
impossibility); the mechanics are **fully functional when reachable**
(source-verified, not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `harvest_perennial_block`, order 150.5, `field_work`, phase `M/A/E`, closed schema `fieldId`/`field_id` + `dry_run`, required field alternative, owner-hour 3. | source-verified |
| Reachable | Block exists and is bearing; age gate evaluated before any mutation. For grape, unreachable in one 365-day run. | source-verified |
| Executed | Inline tool handler → `harvestBlock(..., context.seed)`; seed is passed from dispatch context, not caller. | source-verified (dispatcher not probed) |
| Effective | Mints a value-bearing `FRUIT-<fieldId>-<year>` lot with engine-derived quantity, grade, value and instant-sale basis; records real yield history. | source-verified |
| Observable | Success data carries `lotId`, `quantityLb`, `valueCents`, `grade`, `qualityFactor`, `trainingSystemYieldFactor`, sale redirect; rejection codes specific. | source-verified |
| Settled/durable | `lastPerennialHarvestYearIndex` on the field survives block removal; history bounded to 4. | source-verified |
| Repeatable | Field-level and block-level once-per-year guards plus `DUPLICATE_LOT` id guard. | source-verified |

## Complete trace

- **Tool/schema.** `tools/registry/perennial-blocks.ts:358-421`. `DUPLICATE_LOT`
  is remapped to `PRECONDITION_FAILED` with `reason: 'DUPLICATE_LOT'` at the
  tool boundary (`:409-417`).
- **Engine.** `engine/perennial-blocks.ts#harvestBlock` (`:962-1118`):
  unknown field/block/profile; `lastPerennialHarvestYearIndex === year` →
  `ALREADY_HARVESTED`; `age < bearingAgeYears` → `NOT_BEARING`; establishment-day
  guard; existing non-advisory/non-skipped history for the year →
  `ALREADY_HARVESTED`; existing lot id → `DUPLICATE_LOT`.
- **Grade.** `qualityFactor` from `perennialBlockFactor`; `yieldFactor` from
  training system; `quantityLb = max(1, round(acres × 8000 × qualityFactor ×
  yieldFactor))`; grade `US No. 1` if `qualityFactor >= 0.85`, `US No. 2` if
  `>= 0.7`, else `sample`; grade factors `1 / 0.85 / 0.65`;
  `unhaircutValueCents = round(quantityLb × 80 × gradeFactor)` (`:1004-1027`).
- **Lot.** `{ id: 'FRUIT-<field>-<year>', productId: 'grape', quantity, unit: 'lb',
  valueCents, grade, fruitSaleBasis: FRUIT_INSTANT_SALE_BASIS }` (`:1064-1080`).
  No provisional haircut for grape (only strawberry is tagged). `saleRedirect:
  ['sell_perennial_fruit']` (`:1106`).
- **History.** `recordBlockYield` with the real score; `backfillSkippedYears`
  from `establishedYearIndex + bearingAgeYears − 1`; bounded to 4.
- **No double harvest.** Field stamp `lastPerennialHarvestYearIndex` is set on
  the returned state (`:1081-1088`).
- **Ledger/NAV.** No sale posting at harvest: the lot enters inventory at book
  value and NAV inventory rises by that value; cash is untouched until sale.
- **Observation.** A harvest alert `perennial:harvest:<fieldId>` from
  `#perennialBlockAlerts` for bearing blocks with no record after the thin
  window (`:1761-1782`).

## Defects affecting this stage

PG-13 (Low): bare rejection codes (`NOT_BEARING`, `ALREADY_HARVESTED`) carry no
age, next bearing year or enabling tool.

## Regressions

- Positive (not run, multi-year only): a bearing grape block harvests once into
  a unique FRUIT lot, records one real yield row, and a second call is refused.
- Negative (not run): a year-0 grape harvest returns `NOT_BEARING`; a day-0
  establishment-year harvest returns `NOT_BEARING`; a duplicate lot id returns
  `PRECONDITION_FAILED` with reason `DUPLICATE_LOT`. No lot or cash on any
  rejection.
