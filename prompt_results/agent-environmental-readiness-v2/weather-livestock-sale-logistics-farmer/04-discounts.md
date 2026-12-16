# Stage 4 - Discounts

## What works (source-verified)

- A missed pickup cuts the scheduled amount by `penaltyPct` from the outcome, and the rescheduled item keeps the reduced amount, so the delay is a real cash loss.
- Weight and quality discounts at sale are engine-derived: `procedureAdjustedSaleCents` prices clean procedure history through one seam, and processing paths grade by persisted herd state (carcass grades), not caller labels.
- Late-sale haircuts (`applyLateSaleDiscountCents`, `PROCESSOR_LATE_SALE_DISCOUNT_SHARE`) add a second delay penalty.
- Buyer standing can further move terms.

## Gaps for an agent

- The penalty percentage is applied to the scheduled amount but not disclosed before the pickup (the risk band is qualitative) (Low).
- The interaction between the miss penalty and the late-sale discount can stack without a combined cap (Low).

## Verdict

**Functional**: weather delay really discounts the sale.
