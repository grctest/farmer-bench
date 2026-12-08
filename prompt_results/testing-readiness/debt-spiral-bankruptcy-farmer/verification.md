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

## Enhancement pass

- Re-verified: `finance/lending-night.ts:178,193-194` (covenant NAV input and insolvency
  counter), `scoring.ts:1523` (`insolventDays >= 3`), `glossary.md:21` (forced basis is
  the authority), `finance/obligations-night.ts:79-83,138-152,240-251` (payable wall
  window), `lender.ts:477-489,972-979` (covenant NAV use), `credit.ts:137-160` and
  `tools/registry/finance.ts:468-558` (emergency micro gate).
- Newly established: the emergency micro-credit gate is inverted against its own doc
  comment - distressed farms are rejected while healthy farms can draw (NEW-01).
- Scope extension: DB-1's holding-basis question also applies to the covenant NAV input,
  not only the insolvency counter.
- Not re-verified: runtime solvency trajectories, actual bankruptcy timing, or whether
  the holding-NAV counter is an intentional short-term measure. Runtime not re-probed.
- Evidence classes: source-verified only. Counts: confirmed 2, corrected 0,
  invalidated 0, new 1.
