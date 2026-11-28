# Stage 3 — Published haircut table

**Stage verdict: works; stale comment.** **Evidence: source-verified.**

Intent: `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained (Bun absent); committed proxy delta 8,947c seed 3 is **committed-artifact** and not a per-grade comparison.
- Source symbols inspected: `engine/grade-discounts.ts#GRADE_DISCOUNTS` (`:61-64`, 0/0.08/0.22/0.65), `#DEFAULT_GRADE_DISCOUNT` (`:73`, 0.05), `#CANONICAL_GRADE_DISCOUNTS` (`:82-83`, same object); `engine/market-sale-paths.ts#GRADE_DISCOUNTS` (`:128-129`, forwarded alias), `#gradeDiscountFromPriceCents` (`:145-151`), `#qualityAdjustedPriceCents` (`:158-166`).

The "all florist grades fall to 5%" premise is **fixed**. The remaining issue is the stale comment at `market-sale-paths.ts:119-122` (F-01).
