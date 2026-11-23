# Stage 4 — Grade discount

The question is whether `gradeDiscountFromPriceCents` agrees numerically with the discount the live ticket path applies. **No:** grade does reach cash, but through a different helper (`qualityAdjustedPriceCents` inside `settledLotPriceCents`); `gradeDiscountFromPriceCents` is called only to populate a reported number, the ticket hard-codes its `grade_discount` line to zero, and the reported number is recomputed on an already-discounted price.

## What works

- `GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts:22-37`) and `DEFAULT_GRADE_DISCOUNT = 0.05` (`:40`) provide one rate table used by both `qualityAdjustedPriceCents` (`:61-69`) and `gradeDiscountFromPriceCents` (`:48-54`); the alias `gradeDiscountCents` is the same function (`:57`). [[lat.md/enterprise-economics#Chains and sale paths]]
- `settledLotPriceCents` (`:109-191`) applies `qualityAdjustedPriceCents` as a floor for the per-unit price (`:119-122,170-191`), so a `sample` or `feed` lot really prices below `US No. 1`; caller marks are rejected by the premium-signalled guard (`:152-183`).
- `settle_elevator` computes `gradeOnlyDiscountCents = gradeDiscountFromPriceCents(effectiveGrade, price, paidQuantityBu)` (`src/farmbench/tools/registry/logistics.ts:850-854`) and reports it in `data.gradeDiscountCents` (`:982`), so the published helper does have a live caller — but only on the reporting side.

## What is broken or missing for an AI agent

- **F-02 — the ticket applies no grade discount line.** `buildSettlementTicket` is invoked with `gradeDiscountCents: 0` (`logistics.ts:923-934`, especially `:928`) and an explicit comment that grade is "already inside the per-unit price" (`:920-922`). An agent that sums `ticketLines` (`logistics.ts:1010`) sees no `grade_discount` deduction even though `data.gradeDiscountCents` is positive.
- **F-02 — the reported number double-counts.** The `price` passed to `gradeDiscountFromPriceCents` at `:850` is already the grade-adjusted `price` from `settledPricing.priceCentsPerUnit` (`:764`), so the reported discount is `rate × discounted price × quantity`, smaller than and numerically inconsistent with the true haircut (`rate × market price × quantity`) embedded in cash. [[lat.md/marketing-channels#Elevator and freight]]
- **F-02 — `data.gradeDiscountCents` is mislabelled.** It is set to `gradeOnlyDiscountCents + extraDockageCents` (`logistics.ts:855-857,982`), so it conflates the grade haircut with cracked/mixing/inspection dockage; only the dockage part is actually posted (`:870-893`).
- **F-08 — the legacy elevator table is dead.** `gradeDiscountTableCents`/`gradeDiscountCents` in `elevator.ts:259-267` has no caller outside the public barrel and unit tests; an agent reading [[lat.md/marketing-channels#Elevator and freight]] may recompute with the wrong table.

## How to fix

1. Change `settledLotPriceCents` to also return the applied grade haircut in cents (rate × unadjusted market quote × quantity) and have `settle_elevator` pass that value as `buildSettlementTicket`'s `gradeDiscountCents`, removing the hard-coded `0` at `logistics.ts:928`; do not also deduct it from cash, since it is already in `price`.
2. Keep `gradeDiscountFromPriceCents` only as a published quote helper, call it with the *unadjusted* market quote, and rename the reported field to `gradeHaircutCents`, splitting out `extraDockageCents` into its own field.
3. Either delete `elevator.ts:259-267` or re-export the canonical `market-sale-paths.ts` rate table so there is one grade table on the public surface.

## Evidence

Source-verified: `engine/market-sale-paths.ts:22-68,109-191`; `tools/registry/logistics.ts:764,850-857,920-934,982,1010`; `engine/elevator.ts:259-267`; `tests/unit/engine/insurance-leases-safety-upkeep.test.ts:13-14,80`. No fixed-seed elevator probe was run; the single `--seed 1` probe was `noop_loop` only.
