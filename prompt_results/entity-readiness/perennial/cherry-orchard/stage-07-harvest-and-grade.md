# Stage 07 — Harvest and grade

**Stage verdict:** complete (source-verified; runtime not probed), subject to the
unreachable bearing gate inside a single year (CH-01).

## Trace

`harvest_perennial_block` (`perennialBlockToolEntries`, order 150.5, domain
`field_work`, phase `M/A/E`, 3 owner hours) → optional frost gate
(`frostHarvestGateForField`, see stage 11) → `harvestBlock(state, fieldId,
clock, seed)`.

`harvestBlock` gates, in order:

1. `UNKNOWN_FIELD` / `NO_PERENNIAL_BLOCK` / `UNKNOWN_PRODUCT`.
2. `ALREADY_HARVESTED` when `field.lastPerennialHarvestYearIndex ===
   clock.yearIndex` (field-level, survives block removal).
3. `NOT_BEARING` when `age < 5` (or establishment-day guard).
4. `ALREADY_HARVESTED` when a real `yieldHistory` row already exists for the
   crop year.
5. `DUPLICATE_LOT` when `FRUIT-<fieldId>-<year>` is already in inventory (the
   tool maps it to `PRECONDITION_FAILED` with `reason: 'DUPLICATE_LOT'`).

On success it computes `qualityFactor = perennialBlockFactor(...)`, the training
yield factor, then:

```
quantityLb = max(1, round(acres × 10_000 × qualityFactor × yieldFactor))
grade = qualityFactor >= 0.85 ? 'US No. 1'
      : qualityFactor >= 0.7  ? 'US No. 2'
      : 'sample'
gradeFactor = 1 / 0.85 / 0.65
valueCents = round(quantityLb × 90 × gradeFactor)
```

- Lot id `FRUIT-<fieldId>-<year>`, productId `cherry`, unit `lb`,
  `fruitSaleBasis: FRUIT_INSTANT_SALE_BASIS` (`saleBasis: 'instant-sale'`,
  `holdingWindow: 'none'`, `holdingTimeDiscountCents: 0`).
- `recordBlockYield(state, fieldId, qualityFactor, clock)` records the score as
  `min(1, round(qualityFactor×100)/100)`, appends to `yieldHistory` bounded to
  `MAX_BLOCK_YIELD_HISTORY = 4`, and then `backfillSkippedYears` marks missing
  bearing years as `skipped: true`.
- `field.lastPerennialHarvestYearIndex` is set to `clock.yearIndex`.
- Returned data redirects the sale to `sell_perennial_fruit`.

## Grade / yield interaction (cherry arithmetic)

With age-5 full care and neutral load, the factor is 0.889–0.917 → US No. 1 at
full care; an unpruned block lands at 0.756–0.779 → US No. 2. A block dragged
below 0.7 by injury/disease/overload produces `sample`, which cannot sell
(`QUALITY_REFUSED`); the refused lot exits only through the paid 2,500¢ disposal
(donation and forced-sale both route to it — CH-15 covers the missing lien check).

## Evidence matrix

| Aspect | Source symbol | Detail | Evidence |
|---|---|---|---|
| Tool / schema | `harvest_perennial_block` | order 150.5, `M/A/E`; required field alias; 3 owner h | source-verified |
| Age gate | `harvestBlock` | `NOT_BEARING` while `age < 5` | source-verified |
| Double-harvest guard | `field.lastPerennialHarvestYearIndex` + `yieldHistory` | field-level and block-level | source-verified |
| Lot id / unit | `harvestBlock` | `FRUIT-<fieldId>-<year>`, `lb`, product `cherry` | source-verified |
| Grade thresholds | `harvestBlock` | ≥0.85 / ≥0.7 / sample with 1 / 0.85 / 0.65 | source-verified |
| Value | `harvestBlock` | `quantityLb × 90 × gradeFactor` | source-verified |
| History bound | `recordBlockYield`, `MAX_BLOCK_YIELD_HISTORY` | ≤ 4; score clamped 0..1; `advisory` flag stored | source-verified |
| Skipped backfill | `backfillSkippedYears` | fills gaps in bearing years during harvest | source-verified |
| Observation | `harvestBlock` result + `perennialBlockView` | `saleRedirect`, grade, `nextHarvestYearIndex` | source-verified |

## Notes

- `recordBlockYield` drops entries with `.slice(-4)`; an advisory burst can
  evict a real record (CH-09).
- `record_block_yield` is advisory only and never consumes the year's real
  harvest record.
- No second lot can be minted for the same crop year; the inventory lot id is
  deterministic and checked.
