# Stage 2 — Eligibility and advance (warehouse receipt)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Receipt-only grain | `eligibleCollateralFromState` filters inventory by `hasWarehouseReceipt` (prompt WR-01 resolved) | Pass |
| Outlet-aware valuation | Each receipted lot goes through `collateralOutletLotDecision` (quality/hold/contamination fallbacks) | Pass |
| Advance once | `collateralAdvanceCents` = `round(eligibleTotal × ADVANCE_RATE_PCT)`; `borrowingBaseFromState` is the single composition | Pass |
| No caller advance | Advance rate is a published constant (`COLLATERAL_ADVANCE_PCT`), not a tool argument | Pass |

Trace: `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `#collateralAdvanceCents`, `#borrowingBaseFromState`. No finding (WR-A is the receipt-issuance gate, not the advance math).
