# Stage 4 - Discounts

Weight and quality discounts driven by heat or rain delay.

## What works

- The miss penalty is applied to the scheduled payment:
  10% + up to 10% for weather severity, or 15% for a welfare refusal
  (`livestock-health.ts:461-463`), and the reduced amount is what the processor
  payment settles.
- Quality-based pricing is separate and state-derived: milk components/SCC,
  honey grade, egg premiums, weaned-calf premiums and residue gates all feed
  `sellLivestockProduct` from persisted state, with caller quality keys echoed
  as ignored (`registry-livestock-sales.ts:480-530`).
- The sale path refuses caller price overrides (`INVALID_SALE`,
  `registry-livestock-sales.ts:517-525`).

## What is broken or missing

1. **The discount is never recognized in the books.** The sale books a
   receivable at full revenue; a miss only reduces the later scheduled
   settlement. No entry writes off the difference, and `receivables` is counted
   in NAV (`scoring.ts`), so the discount has zero effect on profit and NAV -
   only cash is lower and later. The notice claims a payment cut the books do
   not record. Severity: High.
2. **Repeated misses compound without a cap.** Each miss cuts 10-20% of the
   *current* amount and adds three days, so a heat wave can multiply the
   receivable toward zero with no floor or aggregate cap
   (`livestock.ts:700-725`, `livestock-health.ts:417-428`). Severity: Low.
3. **No weight or quality change from the delay.** The animals are removed at
   booking, so waiting does not change weight, condition or grade - the
   "delay discount" is purely the payment percentage, not a biological loss.
4. **The penalty percentage is not published before the sale.** The agent can
   see a risk band but not the expected discount range for a given forecast.

## Fixes

- On a miss, post a balanced loss entry (`livestock_sales` or a new
  `pickup_shortfall` debit against `receivables`) for the difference, and
  reduce the receivable record; keep the reschedule.
- Cap the aggregate pickup penalty per receivable (for example 30%) and
  publish the remaining budget.
- Publish the expected penalty band in the status read and in the sale
  response before confirmation.
