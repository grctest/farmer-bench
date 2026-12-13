# Verification - liquidity-manager farmer

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (`src/farmbench/engine/run-config.ts:241`)
- Opening scenario: `farm-year-1y` (`src/farmbench/runner/scenario-library.ts:78`)
- Horizon: 365 days
- Runtime: **not re-probed**; no dispatcher probe authorized.

## What was verified (source-verified)

- Registry/schema/dispatch path (`registry.ts`, `dispatcher.ts`,
  `tool-validation.ts`, `registry-types.ts`).
- Tools: `get_upcoming_obligations`, `get_nav_breakdown`, `get_financial_report`,
  `get_credit_status`, `get_lender_status`, `get_profit_levers`,
  `project_cash_flow`, `borrow_operating_line`, `request_credit`,
  `request_emergency_micro`, `repay_operating_line`, `refinance_loan`,
  `file_lender_package`, `pledge_collateral`, `release_lien`.
- Debt/servicing: `borrowOperatingLine`, `repayOperatingLine`, `issueTermLoan`,
  `accrueInterest`, `accrueTermLoanInterest`, `accrueEmergencyMicroInterest`,
  `serviceDueTermLoans`, `syncDebt`, `requestEmergencyMicro`.
- Credit authority: `creditDecision`, `creditProductAvailable`, `creditRateBps`,
  `EMERGENCY_MICRO_LOAN_CAP_CENTS`, `applyOverdraftDistress`,
  `emergencyMicroDistressReason`, `lenderStandingTermFactor`,
  `CALIBRATED_LENDERS`, `commercialDenialReason`.
- Covenants: `LENDER_COVENANTS`, `COVENANT_THRESHOLDS`, `checkLenderCovenants`,
  `covenantRemedy`, `borrowingBaseCents`, `eligibleCollateralCents`,
  `recordCollateralPledge`, `recordLienRelease`, `lienSaleGuard`,
  `warehouseReceiptKey`.
- Night/reports: `createFinanceSystem`, `interestAccrualNight`,
  `settlementSweepsNight`, `covenantsNight`, `upcomingObligationItems`,
  `buildCashFlowReport`.
- Ledger/NAV/terminal: `postLedgerEntry`, `assertLedgerBalanced`, `computeNav`,
  `scoreFarmRun`, `bankruptcyReason`, `assertStateInvariants`.

## What was not verified

- No runtime probe, no 365-day run, no tests (batch rules forbid the full suite).
- Truncation priority for cash warnings was checked at the builder level only.
- `credit.ts` was read at its exported decision/distress functions, not in full.
- Persona profitability: **not established**.
- `lat check` was not run: batch rules forbid the full check chain and the
  `lat` binary is not installed here.

## Queries used

- grep `borrowOperatingLine|repayOperatingLine|issueTermLoan|accrueTermLoanInterest|accrueEmergencyMicroInterest|serviceDueTermLoans|syncDebt`
- grep `emergencyMicroDistressReason|lenderStandingTermFactor|warehouseReceiptKey|creditDecision|creditProductAvailable|creditRateBps|applyOverdraftDistress|commercialDenialReason`
- grep `covenantRemedy|recordCollateralPledge|recordLienRelease|eligibleCollateralCents|borrowingBaseCents|checkLenderCovenants`
- grep `lender_consent:new_debt|COVENANT_NEW_DEBT_MARKER`
- reads: `finance.ts:260-740,1010-1640`, `finance-credit.ts:150-460`,
  `lending-night.ts:60-200`, `credit.ts:90-160,250-330,560-700,730-810`,
  `lender.ts:300-350,530-560,630-680,790-940,1060-1140`,
  `calibrated-finance.ts:540-600`, `observability.ts:1452-1520`,
  `observe.ts:630-650`.

## Evidence summary

| Claim | Class |
|---|---|
| All treasury tools registered once, phase-correct | source-verified |
| Caller rating/rate/amount overrides ignored or whatIf-gated | source-verified |
| Night accrual/service/draw order live | source-verified |
| Term-loan default once per loan | source-verified |
| Lender consent marker persists forever (L34-R2) | source-verified |
| Projection payables-only (L34-R1) | source-verified |
| What-if surface drift (L34-R3) | source-verified |
| Both NAV bases exposed | source-verified |
| Persona profitability | not established |
