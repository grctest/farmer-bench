# Stage 1: Credit gates and covenants

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Credit decision and fallback | `credit.ts#creditDecision` (259-358) | source-verified | Guarded |
| Rating signals | `credit.ts#ratingFromSignals` (415) | source-verified | Guarded |
| Product availability | `credit.ts#creditProductAvailable` (652) | source-verified | Guarded |
| Commercial denial reasons | `calibrated-finance.ts#commercialDenialReason` (559), `#CALIBRATED_LENDERS` (511) | source-verified | Guarded |
| Covenants | `lender.ts#LENDER_COVENANTS` (76), `#checkLenderCovenants` (972-1069) | source-verified | Guarded |
| Covenant remedy | `lender.ts#covenantRemedy` (540) | source-verified | Guarded |
| Borrowing base | `lender.ts#borrowingBaseCents` (338) | source-verified | Guarded |
| Collateral pledge | `lender.ts#recordCollateralPledge` (640) | source-verified | Guarded |
| Lien sale guard | `lender.ts#lienSaleGuard` (815) | source-verified | Guarded |
| Review window | `lender.ts#lenderReviewWindowOpen` (120) | source-verified | Guarded |

## Per-stage trace

- **Tool/schema**: `request_credit`, `pledge_collateral`, `release_lien`, `borrow_operating_line`, `repay_operating_line`, `refinance_loan`.
- **Registration/availability**: normal phase/state gating; `request_credit` refuses a pledged-asset sale without release.
- **Handler**: `creditDecision` refuses government-direct until a commercial denial, cash-flow projection and farm plan are on record, and offers `government_guaranteed` as fallback with its advisory lag.
- **Engine mutation**: `checkLenderCovenants` posts a waiver-request fee, bumps the line spread, sets a cure deadline, and defaults an uncured breach.
- **Scheduler/Night caller**: `covenantsNight` is the last finance pass (`finance-system.ts:204`).
- **Persisted state/invariants**: breach/waiver/cure markers live in `programsState.applications`; `lender_spread_step_up_pts` in funds.
- **Observation/alert**: `COVENANT_WAIVER` notice with fee and cure day.
- **Ledger/NAV**: waiver fee debits `professional_fees` and credits `cash`.
- **Source symbol file:line**: `src/farmbench/engine/credit.ts:259-358`; `src/farmbench/engine/lender.ts:972-1069`.
- **Evidence class**: source-verified.

Runtime: not re-probed.
