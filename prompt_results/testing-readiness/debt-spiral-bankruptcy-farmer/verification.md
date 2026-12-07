# Verification

## Fixed setup

Seed 42, `realism_v1`, "standard diversified farm", 365 days. No model provider or dispatcher probe; runtime **not re-probed**.

## What was verified

- Credit decision/fallback: `credit.ts:259-358`.
- Covenant check, fee, cure and step-up: `lender.ts:972-1069`.
- Interest, sweeps and covenant Night order: `finance-system.ts:142-207`; `finance/lending-night.ts:71-208`.
- Insolvency counter basis: `finance/lending-night.ts:193-204`.
- Terminal authority: `scoring.ts:1516-1534,786-787`; dispatcher gate `dispatcher.ts:1196-1206`.
- Liquidation priority and discharge: `fsa.ts:214-288`.
- Payable wall filtering: `finance/obligations-night.ts:62-159`.

## What was not verified

- Runtime solvency trajectories and actual bankruptcy timing.
- Whether the holding-NAV counter is an intentional short-term measure despite the glossary (DB-1 needs an owner decision).
- Downstream insurance billing of an overdue premium once it leaves the wall (DB-2 severity may rise if billing also misses it).

## rg / grep queries used

- `creditDecision|ratingFromSignals|creditProductAvailable|applyOverdraftDistress|emergencyMicroLoanInterestCents|EMERGENCY_MICRO_LOAN_CAP_CENTS` in `credit.ts`.
- `LENDER_COVENANTS|checkLenderCovenants|covenantRemedy|borrowingBaseCents|recordCollateralPledge|lienSaleGuard|lenderReviewWindowOpen` in `lender.ts`.
- `borrowOperatingLine|issueTermLoan|accrueInterest|repayOperatingLine|serviceDueTermLoans` in `finance.ts`.
- `upcomingObligationItems` in `finance/obligations-night.ts`.
- `liquidationPriority|debtDischarge|fsaPaymentCents` in `fsa.ts`.
- `bankruptcyReason|isBankrupt` in `scoring.ts`.
- `CALIBRATED_LENDERS|commercialDenialReason` in `calibrated-finance.ts`.

## Evidence summary

- Source-verified: all matrices.
- Committed-artifact: none.
- Runtime-probed: none.
- Historical: none.
