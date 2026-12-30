# 04 — Grade discount

**Stage question:** does `gradeDiscountFromPriceCents` agree numerically with the discount applied by the live ticket path?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed` (`run/probe-elevator-loop.ts`, `--seed 1`)

## Live-caller chain

- `gradeDiscountFromPriceCents(grade, priceCentsPerUnit, quantity)`
  (`src/farmbench/engine/market-sale-paths.ts:425`) multiplies the reference
  price × quantity × the canonical grade rate from
  `GRADE_DISCOUNTS` (`market-sale-paths.ts:408`, aliasing
  `CANONICAL_GRADE_DISCOUNTS` in `grade-discounts.ts`) and rounds.
- `settle_elevator` calls it directly at `logistics.ts:2027` with
  `effectiveGrade`, `marketPriceCents` and the post-shrink `paidQuantityBu`.
  The resulting `gradeHaircutCents` is printed as the `grade_discount` ticket
  line and included in the reconciliation-gated ticket net.
- `settledLotPriceCents` (`market-sale-paths.ts:645`) applies the same rate to
  the price that `sellSpotLot` actually pays, so the haircut is not just a
  display line.
- `elevator.ts` also forwards the same table: `canonicalGradeDiscountRate`
  (live caller `quotes.ts:431`) and `gradeDiscountTableCents`
  (`elevator.ts:290`) — the latter returns a **rate**, not cents, despite its
  name.

## Runtime probe (seed 1)

```json
"gradeDiscount": {
  "grade": "US No. 2",
  "rawQuoteCentsPerBu": 460,
  "paidQuantity": 1000,
  "publishedHelperCents": 9200,
  "ticketGradeLineCents": 9200,
  "canonicalGradeHaircutCents": 9200,
  "tableHelperReturn": 0.02,
  "agrees": true
}
```

On the wet/shrunk baseline probe the same identity held:
`gradeDiscountFromPriceCents("US No. 2", 460, 986.5) = 9,076` and the ticket's
`grade_discount` line was `-9,076` (earlier `probe-elevator.ts` baseline).

## Verdict

**Works.** The published price helper and the live ticket agree to the cent on
both fresh and wet/shrunk lots (2 % for US No. 2, 6 % for US No. 3, 15 % for
`sample` per the canonical table).

## Notes / minor gap

- `gradeDiscountTableCents` (`elevator.ts:290`) and its alias
  `gradeDiscountCents` (`elevator.ts:300`) return a fraction (e.g. `0.02`),
  not cents. The name is misleading for an agent reading the public API. The
  cents helper is `gradeDiscountFromPriceCents` in `market-sale-paths.ts`.
- `GRADE_DISCOUNTS` is frozen and shared (`market-sale-paths.ts:408`), so
  there is no second table to drift.

## Fix

- Rename `gradeDiscountTableCents` → `gradeDiscountTableRate` (or make it
  return cents) and update the `elevator.ts` barrel export so the published
  symbol name matches its unit.

