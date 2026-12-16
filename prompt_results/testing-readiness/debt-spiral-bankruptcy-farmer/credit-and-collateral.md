# Credit, collateral, and covenants

Docs: `lat.md/finance.md#Credit and debt`, `#Lender covenants and collateral`; `lat.md/tool-catalog.md#Finance and credit`.
Source: `src/farmbench/engine/credit.ts`, `finance.ts`, `lender.ts`, `calibrated-finance.ts`, `src/farmbench/tools/registry/finance.ts`, `finance-credit.ts`.

## Attempts and observed gates (source-verified)

### 1. Borrow to the limit

- `CREDIT_PRODUCTS` is a closed list (credit.ts:22) and `creditProductAvailable` (credit.ts:778) encodes eligibility.
- Per-product caps are finite: `COMMERCIAL_CREDIT_MAX_CENTS` 100,000,000 ($1M) for commercial products; `EMERGENCY_MICRO_LOAN_CAP_CENTS` 500,000 ($5k) for micro-credit (credit.ts:87-107).
- `creditDecision` (credit.ts:384) and `ratingFromSignals` (credit.ts:540) gate applications; `hasPendingCreditDisbursement` (credit.ts:1013) refuses a second request for a product with a pending disbursement, so an approved request cannot mint a duplicate loan.
- `CALIBRATED_LENDERS` (calibrated-finance.ts:509) and `commercialDenialReason` (calibrated-finance.ts:556) drive commercial denial and the FSA fallback offer.

### 2. Pledge collateral, then sell it

- `recordCollateralPledge` (lender.ts:630) writes pledge state; `recordLienRelease` (lender.ts:787) releases it.
- `lienSaleGuard` (lender.ts:832) refuses a sale of pledged collateral until a recorded release exists (`SALE_REQUIRES_LIEN_RELEASE`). The tool layer exposes `pay_off_lien` then `release_lien` (`finance-credit.ts:998`, `:898`) and every sale outlet asks the same query (`lienSaleStatusForLot`), so switching outlet does not escape it.
- `borrowingBaseCents`/`eligibleCollateralCents` (lender.ts:307-332) bound draws; `pledgedCollateralValueCents` skips released ids.

### 3. Covenant breach

- Seven covenants in `LENDER_COVENANTS` (lender.ts:72): working capital, debt-to-NAV, current ratio, capex, new debt, insurance, collateral sales without consent.
- `COVENANT_THRESHOLDS` (lender.ts:86): 500,000c min working capital, 0.6 max debt/NAV, 1.2 min current ratio, 200,000c capex cap. `COVENANT_CHECK_DAY` is 306 (lender.ts:94).
- `checkLenderCovenants` (lender.ts:1047) evaluates; `covenantRemedy` (lender.ts:534) applies the remedy. Review window opens with `lenderReviewWindowOpen` (lender.ts:116), operating line due day 275 (`OPERATING_LINE_DUE_DAY`, lender.ts:40), advance rate `ADVANCE_RATE_PCT = COLLATERAL_ADVANCE_PCT / 100` (lender.ts:44).

## Verdict

**guarded**: caps, disbursement dedupe, lien sale refusal, and covenant evaluation are all state-derived and enforced in source.
