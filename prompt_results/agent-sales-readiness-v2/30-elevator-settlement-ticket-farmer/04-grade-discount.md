# Stage 4 - Grade discount

Question: *does `gradeDiscountFromPriceCents` agree numerically with the discount applied by the live ticket path?*

Verdict: **Partially functional.** The *rate table* is shared, so a grade downgrade does reduce payable cash. But the published helper is not what builds the ticket's grade line, and the two numbers printed in the same tool response can disagree by an order of magnitude.

Design-doc basis: `lat.md/enterprise-economics.md` (Chains and sale paths), `lat.md/marketing-channels.md` (Elevator and freight), `lat.md/crops.md` (Engine-authoritative settlement).

## Evidence matrix

| Gate | Status | Basis |
| --- | --- | --- |
| Exposed | Yes | helper exported via `src/farmbench/public/engine-markets.ts`; ticket line in `settle_elevator` |
| Reachable | Yes | called inside `settle_elevator` (`logistics.ts:1895-1899`) |
| Executed | Yes | probes `baseline`, `bin-mixing`, `grade-line` |
| Effective | Partial | the rate is embedded in `qualityAdjustedPriceCents`; the helper's output is only a reported field |
| Observable | Yes | `gradeDiscountCents` and `canonicalGradeHaircutCents` are both in the result |
| Settled/durable | Yes | cash is posted and reconciled |
| Repeatable/economical | Yes | pure arithmetic |

## Trace

- Tool/schema: `settle_elevator` result fields `gradeDiscountCents`, `canonicalGradeHaircutCents`.
- Handler: `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` (`market-sale-paths.ts:384-390`) is called at `logistics.ts:1895` only to fill `canonicalGradeHaircutCents` (`logistics.ts:2121`).
- Engine mutation: the real grade effect is inside `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`market-sale-paths.ts:476-718`) via `qualityAdjustedPriceCents` (`market-sale-paths.ts:397-405`), which applies the same `GRADE_DISCOUNTS` table from `src/farmbench/engine/grade-discounts.ts:15`.
- Ticket line: `gradeHaircutCents = max(0, ticketGrossCents - ticketShrinkCents - round(paidQuantity * priceBeforeCertification))` (`logistics.ts:1908-1913`), i.e. a residual, not the helper.
- Scheduler/Night caller: none for this helper; Night grade aging writes the lot grade.
- Persisted state/invariants: grade is on the lot; the haircut is not persisted.
- Observation/alert: `netQuoteCentsPerUnit` in the sales slice uses `canonicalGradeDiscountRate` (`src/farmbench/engine/elevator.ts:322-324`) but is pruned (F-01).
- Ledger/NAV: the price reaches cash through `sellSpotLot` (`src/farmbench/engine/markets.ts:932-1138`).

## Probe evidence

`seed 1`, `bun /tmp/opencode/elevator-probe.ts baseline` (wet US No. 2, value 500c/bu):

```
grade: "US No. 2", rawQuote 469, paidQuantity 986.5
ticketGradeLineCents:        8878
canonicalGradeHaircutCents:  9076
publishedGradeDiscountCents: 9076
legacyNumericVsLive:         6210   (443122 vs 436912)
```

`seed 1`, `bun /tmp/opencode/elevator-probe.ts grade-line` (US No. 2, book value 30c/bu):

```
priceCentsPerUnit: 30
ticketLines: [{gross 460000}, {grade_discount -430000}]
ticketGradeLineCents:        430000
canonicalGradeHaircutCents:  9200
publishedHelperCents:        9200
```

So the helper and the ticket agree only when the grade-adjusted market quote binds. When the lot's book value (or a dock, or a counterparty term) binds, the ticket's `grade_discount` line absorbs the entire difference and overstates the grade discount by 46x in this probe.

A separate unit defect: `src/farmbench/engine/elevator.ts#gradeDiscountTableCents` (`elevator.ts:328-335`) returns a *rate* (`0.02`), and its alias is literally `gradeDiscountCents` (`elevator.ts:338`); the public barrel exports that alias (`src/farmbench/public/engine-markets.ts:39`). `market-sale-paths.ts` exports a different `gradeDiscountCents` that really returns cents (`market-sale-paths.ts:393`).

## What works

- One `GRADE_DISCOUNTS` table feeds every grade rate; a downgrade always lowers the ceiling.
- The ticket reconciles to cash (`settlementCashReconciliation`, `elevator.ts:1197-1206`, live at `logistics.ts:2010`).
- The canonical haircut is reported beside the ticket line, so the disagreement is observable.

## What is broken or missing

1. **F-07 (Medium)** - the ticket `grade_discount` line is a residual plug; it is not the published grade haircut and can include book-value cap, dock and standing effects.
2. **F-19 (Low)** - the public `gradeDiscountCents`/`gradeDiscountTableCents` names return a rate, not cents; the same name means cents in `market-sale-paths.ts`.
3. Rounding differs: `qualityAdjustedPriceCents` rounds per unit before multiplying, while `gradeDiscountFromPriceCents` multiplies and rounds once (198c apart in the baseline probe).

## How to fix

- Build the ticket grade line from `gradeDiscountFromPriceCents` and add explicit lines for the remaining price bridge (book-value cap, dock, counterparty adjustment), so every label is true and the sum still reconciles.
- Rename the elevator rate helper to `gradeDiscountRate` and publish the cents helper under one name in both modules.
- Share one rounding order between the quote and the helper.

## Regression scenarios

- Positive: for any lot, `gradeDiscountFromPriceCents(grade, rawQuote, paidQty)` equals the ticket's `grade_discount` line and `elevatorSettlementCents` equals the ticket net.
- Negative: when book value binds, a separate `book_value_cap` line carries the difference and the grade line stays canonical; a specialty grade still gets its own rate.
