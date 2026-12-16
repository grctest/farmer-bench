# Verification - liquidity manager

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Performed (source-only)

- Read the prompt in full and the shared context docs.
- Resolved named symbols with grep: `borrowOperatingLine`, `repayOperatingLine`, `issueTermLoan`, `accrueInterest`, `accrueTermLoanInterest`, `accrueEmergencyMicroInterest`, `serviceDueTermLoans`, `syncDebt`; `creditDecision`, `creditProductAvailable`, `creditRateBps`, `EMERGENCY_MICRO_LOAN_CAP_CENTS`, `applyOverdraftDistress`; `CALIBRATED_LENDERS`, `commercialDenialReason`; `LENDER_COVENANTS`, `COVENANT_THRESHOLDS`, `checkLenderCovenants`, `covenantRemedy`, `borrowingBaseCents`, `eligibleCollateralCents`, `recordCollateralPledge`, `recordLienRelease`, `lienSaleGuard`; `createFinanceSystem`, `interestAccrualNight`, `settlementSweepsNight`, `covenantsNight`, `upcomingObligationItems`, `buildCashFlowReport`; `postLedgerEntry`, `assertLedgerBalanced`, `computeNav`, `scoreFarmRun`, `bankruptcyReason`, `assertStateInvariants`.
- Read `get_lender_status` and `project_cash_flow` handler descriptions/data to confirm what-if isolation and payables-only disclosure.

## Not performed

- No dispatcher probe, fixed-seed run, live provider or full check chain (no operator authorization).
- No runtime success claimed.

## Reproduce

```sh
grep -n "whatIf\|receivablesCents\|guaranteePct" src/farmbench/tools/registry/finance.ts
grep -rn "COVENANT_COLLATERAL_SALE_MARKER" src/farmbench/engine
```
