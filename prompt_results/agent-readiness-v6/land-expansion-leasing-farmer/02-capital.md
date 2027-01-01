# Stage 2 — Capital

## Verdict

**Functional** (source-verified, current tree 2026-12-31; the pre-remediation
2026-12-28 verdict was "Partially functional", preserved below for provenance). Credit products, operating-line draws,
emergency micro-loans and lender packages are wired end-to-end; caller-supplied
rate/rating values are rejected or echoed as `ignoredArgs`. Two gaps: the
commercial underwriting screen ignores term debt (LAND-06), and the
`no_collateral_sale_without_consent` covenant has no writer (LAND-04).

## Evidence matrix

| Gate | Tool / action | Registration & schema | Availability | Handler → engine mutation | Night caller | Persisted / invariant | Observation / ledger | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Term credit application | `request_credit` (`finance`, `borrow_credit`) | `finance-credit.ts:239` | always; one pending per product/year | `creditDecision`, `creditRateBps`, schedules `credit_disbursement` | `interestAccrualNight` settles disbursements → `issueTermLoan` | `finance.termLoans`, ledger `term_loan` | `CREDIT_DENIED` + `enablingTool`, `LEAD_TIME_EXCEEDS_HORIZON` | `creditDecision`, `creditRateBps`, `issueTermLoan` | source-verified |
| Operating line | `borrow_operating_line` (`finance`) | `finance.ts:377`, schema includes `consent` | always | `borrowOperatingLine`; caps at `operatingLineCents + collateralHeadroom` | `interestAccrualNight` accrues | `debtCents` == operating line + accrued interest | `LOAN_LIMIT_EXCEEDED` with `enablingTool:'get_lender_status'` | `borrowOperatingLine` | source-verified |
| Emergency micro | `request_emergency_micro` (`finance`) | `finance.ts:590` | requires `emergencyMicroDistressReason(state) != null` | `requestEmergencyMicro` | `interestAccrualNight` | `termLoans` (micro) | `NOT_ELIGIBLE` / `OPEN_EMERGENCY_LOAN` with enabling tool | `emergencyMicroDistressReason` | source-verified |
| Pledge collateral | `pledge_collateral` (`finance`) | `finance-credit.ts:957` | resolves machine/structure/lot only | records application key + funds | read by `borrowingBaseFromState` | `programsState.applications` | `borrowingHeadroomCents`, notice | `lienSaleGuard` | source-verified |
| Release lien | `release_lien` (`finance`) | `finance-credit.ts:1088` | requires pledge + payoff (or no secured loan) | `recordLienRelease` | — | applications | `PAYOFF_REQUIRED` → `pay_off_lien` | `lienSaleGuard` | source-verified |
| Lender package | `file_lender_package` (`finance`) | `finance-credit.ts:747` | always | `lenderPackageStatus`/`lenderFiledDocuments` | read by `checkLenderCovenants` | applications | `packageComplete` | `checkLenderCovenants` | source-verified |
| Night debt service | — | — | — | `serviceDueTermLoans` (borrows line, then defaults) | `interestAccrualNight` | one default per loan id | payment-failure `paymentFailureCandidate` | `serviceDueTermLoans` | source-verified |
| Covenant check | — | — | — | `covenantResults`, `covenantRemedy` | `covenantsNight` | breach markers, waiver fees, default finalize | `get_lender_status` | `checkLenderCovenants` | source-verified |
| Borrowing base | — | — | — | `eligibleCollateralFromState` (grain w/ receipt, land equity, livestock, prepaid, insured crop) | draw ceiling | — | `borrowingBaseFromState` | `borrowingBaseFromState` | source-verified |

## Trace

1. `request_credit` validates the product against `REQUESTABLE_CREDIT_PRODUCTS`,
   derives `rating` from applications (`creditRatingFromApplications`), rejects
   caller-supplied `rating`/rate keys into `ignoredArgs`, computes a state
   `creditDecision`, and on approval schedules a `credit_disbursement` at
   `state.clock.day + lagDays` (rejects if the lag crosses the 365-day cutoff via
   `LEAD_TIME_EXCEEDS_HORIZON`).
2. `interestAccrualNight` calls `settleDisbursements` → `issueTermLoan` (term-loan
   record + ledger `term_loan`), then `accrueMicro`, `serviceDueTermLoans`.
3. `borrowingBaseFromState` → `eligibleCollateralFromState` values owned-land
   equity as `max(0, marketValue - mortgage)` (no double count with the mortgage
   line), receipted grain, ID-tagged livestock, prepaid inputs and insured crops.
4. `lienSaleGuard` (`lender.ts:912`) returns `SALE_REQUIRES_LIEN_RELEASE` with
   `enablingTool: 'release_lien'` or `'pay_off_lien'`. The release path requires
   the secured loan to be fully repaid (`PAYOFF_REQUIRED`).
5. `covenantsNight` → `checkLenderCovenants` evaluates `covenantResults`
   (min working capital, max debt-to-NAV, min current ratio, capex cap,
   no new debt, insurance maintained, no collateral sale) and applies remedies.

## Caller-controlled economics checks

- Caller `rating`/`rate`/`premium` keys are listed in `ignoredArgs` and never used.
- `request_credit` computes the down payment from product terms
  (`STORAGE_FACILITY_DOWN_PAYMENT_PCT` / `CALIBRATED_LENDERS.equipmentTerm.downPaymentPct`),
  not from caller input.
- `get_lender_status` `whatIf` overrides are returned separately from recorded
  values, so a caller cannot persist a forged rating.

## Gaps

- **LAND-06 (Medium)**: `request_credit` (and the same calculation in
  `get_credit_status`) sets `debtToAsset = state.finance.debtCents / navCents`,
  `workingCapitalRatio = cashCents / max(1, state.finance.debtCents)` and
  `dscr = cashCents / navCents`. `finance.debtCents` is the operating line only;
  term-loan balances (including land mortgages) never enter the screen, so a farm
  already levered by a mortgage still reads `debtToAsset = 0` and can unlock
  `government_direct` only on the cash/NAV proxy.
- **LAND-04 (Medium)**: `COVENANT_COLLATERAL_SALE_MARKER` is read by
  `covenantInputsFromState` and listed in `covenantResults`, but no tool ever
  calls `withCovenantMarker(..., COVENANT_COLLATERAL_SALE_MARKER)`. The covenant
  is status-only and can never breach.
- **LAND-05 (Low)**: `sell_land` calls `lienSaleGuard(applications, parcelId)`, but
  `resolveCollateralValueCents` only resolves machines, structures and inventory
  lots, so a parcel can never be pledged. Land-mortgage debt is instead handled by
  `landMortgageLoans` netting inside `sell_land`.
- Runtime probe: not performed.

> Implementation status (2026-12-31): every finding raised in this stage is remediated and verified. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md).
