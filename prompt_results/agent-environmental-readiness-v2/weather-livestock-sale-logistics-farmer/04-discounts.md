# Stage 4 - Discounts

## What works (source-verified)

- A missed pickup cuts the scheduled amount by `penaltyPct` from the outcome
  and the rescheduled item keeps the reduced amount, so the future cash
  payment is really smaller (`src/farmbench/engine/livestock.ts`, ~lines
  720-744).
- Weight and quality discounts at sale are engine-derived:
  `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`
  prices procedure history through one seam for live-head outlets (used in
  `src/farmbench/tools/livestock/registry-livestock.ts`, ~lines 2617 and
  2797), and processing paths grade by persisted herd state, not caller labels
  (`lat.md/livestock-systems.md#Movement, processing, and reportables`).
- Late-sale haircuts (`applyLateSaleDiscountCents`,
  `PROCESSOR_LATE_SALE_DISCOUNT_SHARE = 0.05`) add a second delay penalty on
  `send_to_processing` / cull / animal-care outlets - not on the product pickup
  path.

## Gaps for an agent

- **The pickup discount is not a NAV loss.** The receivable was booked at full
  value; the miss only lowers the amount later collected, and no `losses`
  posting clears the difference, so `receivables` stays at par in NAV
  (SL-01, High).
- The penalty percentage is not disclosed before the pickup (the risk band is
  qualitative), and repeated misses compound with no cap (SL-08, SL-06).
- The late-sale discount does not stack on the pickup path, contrary to the
  previous report's claim - they are different outlets.

## Verdict

**Cosmetic on the score, real on cash timing**: weather delay discounts the
cash eventually received but not the reported receivable or NAV.
