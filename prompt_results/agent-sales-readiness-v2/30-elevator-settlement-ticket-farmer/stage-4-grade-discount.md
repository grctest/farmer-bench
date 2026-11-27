# Stage 4 — Grade discount

`gradeDiscountFromPriceCents` is on the live path and the grade haircut is real in price, printed in the ticket and not debited twice. The ticket line is computed from the raw quote so an independent recomputation agrees with the cash posted.

## What works

- `gradeDiscountFromPriceCents` (`engine/market-sale-paths.ts:48-57`) is called at `tools/registry/logistics.ts:1144-1148` with `effectiveGrade`, the raw `marketPriceCents` and paid bushels; its value is reported as `canonicalGradeHaircutCents` (`:1319`). [[lat.md/enterprise-economics#Enterprise economics#Chains and sale paths]]
- The grade haircut reaches cash through `settledLotPriceCents` (`market-sale-paths.ts:109-191`) → `price` (`logistics.ts:1098-1102`) → `sellSpotLot` (`:1169-1180`).
- The ticket's own `gradeHaircutCents` is derived from raw gross minus shrink minus the already-discounted paid amount (`:1149-1158`), so it matches what was actually deducted without a second cash debit (`:1231-1244` comment).
- `data.gradeDiscountCents` and `canonicalGradeHaircutCents` are both returned (`:1318-1319`), and `extraDockageCents` is split out separately (`:1320`).

## What is broken or missing for an AI agent

- Two grade-discount figures are reported (`gradeDiscountCents` from the paid-price difference and `canonicalGradeHaircutCents` from the rate helper); they can differ when reputation, delivery penalties, malting premiums or settled-value floors also move the price. An agent recomputing with only one figure may mis-attribute the change. (F-02)
- The legacy table lookup `gradeDiscountCents` alias in `elevator.ts:259-267` has no production caller; the docs correctly label it legacy, but the published helper remains discoverable. (F-05)

## How to fix

1. Report a single reconciled `gradeHaircutCents` and list separately the reputation, delivery, malting and settled-value adjustments that produced the final price.
2. Delete or mark `@deprecated` the legacy elevator grade table helpers so they cannot be mistaken for the settlement rate.
3. Add a test asserting the ticket line equals `rawGross − shrink − paidQty × price` for a graded lot.

## Evidence

`market-sale-paths.ts:48-57,109-191`; `logistics.ts:1098-1102,1144-1158,1169-1180,1231-1244,1318-1320`; `elevator.ts:259-267`. Probe unavailable (EIO).
