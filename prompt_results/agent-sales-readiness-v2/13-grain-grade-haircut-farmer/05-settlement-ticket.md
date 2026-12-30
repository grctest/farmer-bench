# 05 — Settlement ticket

## What the persona needs

The ticket must show the haircut that was actually applied, and its net must equal cash or receivables posted by the sale.

## Docs intent

- [[enterprise-economics#Chains and sale paths]]: `settledLotPriceCents` applies the grade floor and `GRADE_DISCOUNTS` comes from the canonical table.
- [[marketing-channels#Marketing channels#Elevator and freight]]: `buildSettlementTicket` prices a load and the grade discount is a named line; `settlementCashReconciliation` must reconcile ticket net to cash.

## Source trace

- `settledLotPriceCents` in [market-sale-paths.ts:645](/workspace/farmer-bench/src/farmbench/engine/market-sale-paths.ts:645) computes `gradeAdjustedMarketPriceCents = qualityAdjustedPriceCents(marketPrice, grade)` and uses it (or the lower lot value) as payable.
- `settle_elevator` in [logistics.ts:1886-2140](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:1886) calls `settledLotPriceCents`, then `gradeDiscountFromPriceCents`, then `buildSettlementTicket`.
- `buildSettlementTicket` in [elevator.ts:875](/workspace/farmer-bench/src/farmbench/engine/elevator.ts:875) subtracts `gradeDiscountCents` as a line; `settlementCashReconciliation` in [elevator.ts:1159](/workspace/farmer-bench/src/farmbench/engine/elevator.ts:1159) fails closed with `SETTLEMENT_RECONCILIATION_FAILED` on any variance.
- Receivables: `marketing-contracts.ts` settles forward deliveries via `sellSpotLot(..., 'receivables')` at `qualityAdjustedPriceCents(reputationBasePrice, lot.grade ?? 'US No. 1')` ([marketing-contracts.ts:1415](/workspace/farmer-bench/src/farmbench/engine/marketing-contracts.ts:1415)); the grade floor therefore reaches receivables as well as cash.

## Fixed-seed runtime evidence (`--seed 1`)

Probe `bun /tmp/grade-probe.ts ticket` on a 1,000 bu corn lot with value 500,000c and raw market 460c:

| Grade | Raw quote | Paid price | Ticket gross | `grade_discount` | Ticket net | Cash delta | Reconciles |
|---|---:|---:|---:|---:|---:|---:|---|
| US No. 1 | 460 | 460 | 460,000 | 0 | 460,000 | 460,000 | true |
| US No. 2 | 460 | 451 | 460,200 | -9,200 | 451,000 | 451,000 | true |
| US No. 3 | 460 | 437 | 460,000 | -23,000 | 437,000 | 437,000 | true |
| sample | 460 | 391 | 460,000 | -69,000 | 391,000 | 391,000 | true |

Probe `ticket-value-cap` (US No. 2, value 300,000c):
- payable = 300c/bu; printed gross = 309,200; printed `grade_discount` = 9,200; ticket net = 300,000.
- The true difference from the 460c market quote is 160c/bu (160,000c), not 9,200c.

## What works

- The grade haircut is applied inside the final payable price by `settledLotPriceCents`; the cash delta equals the ticket net in every probe.
- `settlementCashReconciliation` is live and returns `SETTLEMENT_RECONCILIATION_FAILED` if the ticket disagrees with posted cash.
- Receivables from forward deliveries also use the graded price (`qualityAdjustedPriceCents`).

## What is broken or missing for an agent

1. **The printed ticket haircut is algebraically back-solved, not derived from the raw quote (Medium).** `ticketPriceCentsPerBu = priceBeforeCertification + gradeHaircutCents / paidQuantity` ([logistics.ts:2033-2036](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:2033)); `buildSettlementTicket` then subtracts the same haircut, so the net reconciles by construction. For US No. 2 at 460c the printed gross is 460,200 (above the actual 460,000 quote) and the haircut is 9,200 instead of 9,000.
2. **When the lot value cap binds, the ticket misstates the grade discount (Medium).** Probe `VALUE_CAP_300000` prints a 9,200 grade discount and a 309,200 gross for a lot that actually received 300/bu against a 460c quote. The agent cannot use the ticket to reconcile the grade haircut to the market quote.
3. **`ticketGradeDiscountCents` is dead code.** Defined at [elevator.ts:1141](/workspace/farmer-bench/src/farmbench/engine/elevator.ts:1141) with no production caller; the ticket path does not use it.

## Fixes

- Build the ticket from the raw quote: `grossCents = round(rawQuote * paidQuantity)`; `gradeDiscountCents = grossCents - round(gradeAdjustedQuote * paidQuantity)`; add distinct new lines for lot-value cap, reputation and storage docks rather than folding them into `gross`.
- Use one helper (or the same rounding order) for the ticket line and `settledLotPriceCents`.
- Remove or use `ticketGradeDiscountCents`.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **haircut reaches cash and ticket reconciles, but the printed haircut line is not a true reconciliation to the market quote.**

