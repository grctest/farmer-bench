# Stage 7 - Profit

Does a fixed-seed 365-day year reward timing sales around weather and punish
missed pickups through discounts, or is it cosmetic?

Source-only: no season was run for this audit (RULES.md), so this is a
mechanics argument, not a measured P&L.

## What reaches the P&L

- A pickup miss cuts the scheduled processor payment
  (`livestock.ts:700-725`) and `settleProcessingItems` credits receivables only
  by the reduced amount (`market-system.ts:1152-1190`).
- Welfare refusal and quality gates refuse or discount the sale
  (`livestock-health.ts:451-465`, `registry-livestock-sales.ts:960-1050`).
- The sale removes head and inventory and books revenue
  (`registry-livestock-sales.ts:1470-1540`).

## What is cosmetic or mispriced

1. **The miss discount has no profit effect.** The receivable was booked at
   full revenue and the difference is never written off, while `receivables`
   is NAV at par (`scoring.ts:845, 933, 992, 1015, 1093`). Profit is a NAV
   difference, so a discounted pickup changes cash timing only - the notice's
   claimed payment cut is not scored. Severity: High.
2. **Repeated misses compound uncapped** (stage 4), so a heat wave can drive
   the receivable toward zero while NAV stays at the original amount - the
   divergence grows exactly when the weather is worst.
3. **No holding cost for the delay** (stage 3), so waiting is free except for
   the percentage cut.
4. **The sale counterfactual is a static quality patch.**
   `runner/lifecycle-drivers-environmental.ts` registers
   `weather-livestock-sale-logistics-farmer` through a herd/lot-style lens; it
   does not run a 365-day pickup-timing comparison. The committed reference
   year is unprofitable (README), so no profit baseline exists.

## Verdict

Weather affects pickups and pickups affect cash, but the loss is not recognized
in the books and the agent cannot act on the risk signal. The year does not yet
reward weather-smart sale timing over blind booking.

## Fixes

- Write off the pickup shortfall against the receivable at the miss.
- Cap the aggregate penalty and publish the budget.
- Add reschedule/cancel and a pre-pickup alert.
- Add a fixed-seed paired run (timed vs blind sale) asserting the signed NAV
  difference.
