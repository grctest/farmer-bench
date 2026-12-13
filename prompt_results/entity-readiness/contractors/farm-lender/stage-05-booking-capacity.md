# Stage 5 - Booking, lead time and capacity

Verdict: **Partially functional.** Limits and collateral values are code-derived from state, and amounts are integer cents, but pledged collateral is not reconciled with the borrowing base and pledging is not gated by the covenant thresholds.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Line limit = min(tier cap, borrowing base) x package/band factors | `lender.ts#operatingLineLimit:379-404` | source-verified |
| Borrowing base derives from state, not caller | `lender.ts#eligibleCollateralFromState:233-306`, `#borrowingBaseFromState:309-311`; `finance.ts:283` in `request_credit` | source-verified |
| Advance rate 60% | `credit.ts#COLLATERAL_ADVANCE_PCT:832`; `lender.ts#ADVANCE_RATE_PCT:48` | source-verified |
| Collateral value resolves only against a real machine/structure/lot | `lender.ts#resolveCollateralValueCents:710-745` | source-verified |
| Stored grain needs a live warehouse receipt to pledge | `finance-credit.ts:805-826`; `lender.ts#recordWarehouseReceipt:169-189` | source-verified |
| Caller-supplied collateral value is echoed as ignored | `finance-credit.ts:797-804`, data `ignoredArgs` | source-verified |
| Pledge and package filing are idempotent | `lender.ts#recordCollateralPledge:640-652`; `finance-credit.ts:680-683` filters existing keys | source-verified |
| Duplicate pending credit per product is refused | `credit.ts#hasPendingCreditDisbursement`; `finance-credit.ts:208-226`; guarded wrapper `finance.ts:316-353` | source-verified |
| Lead time is enforced against the horizon | `finance-credit.ts:379-409` (`LEAD_TIME_EXCEEDS_HORIZON`) | source-verified |
| Pledging does not check the covenant thresholds | `finance-credit.ts:784-890` reads no covenant input; only day-306 `checkLenderCovenants` does | source-verified |
| Pledged receipted grain is counted twice | see LENDER-02 | source-verified |

## Trace

`record_warehouse_receipt` -> `pledge_collateral` -> `resolveCollateralValueCents` -> `collateral_value:<id>` funds + `collateral_pledge:<id>` marker -> `pledgedCollateralHeadroomCents` -> `borrow_operating_line` ceiling. `request_credit` with `collateralId` -> `recordPendingPledge` -> `settleDueCreditDisbursements` converts the pending pledge at disbursement (`finance.ts:858-875`).

## Notes

- The four covenant thresholds (500,000c working capital, 0.6 D/NAV, 1.2 current ratio, 200,000c capex cap) are evaluated at the day-306 check and in readouts, not at pledge or draw time (LENDER-06/LENDER-09 scope).
- Each pledge must resolve to a real asset value, but there is no aggregate cap against eligible collateral, so repeated pledges accumulate headroom beyond the borrowing base (LENDER-02).
