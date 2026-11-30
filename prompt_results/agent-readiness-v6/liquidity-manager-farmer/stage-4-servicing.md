# Stage 4 — Servicing

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `finance.ts#repay_operating_line`, `#refinance_loan`; Night lending systems | one entry each | source-verified |
| Reachable | `loanId` admitted; debt/cash gates | source-verified |
| Executed | `engine/finance.ts#repayOperatingLine/#serviceDueTermLoans/#syncDebt` | live postings | source-verified |
| Effective | `accrueInterest/#accrueTermLoanInterest/#accrueEmergencyMicroInterest` | principal/interest/cash reconcile | source-verified |
| Observable | `ALREADY_SETTLED`, insufficiency notices | non-destructive | source-verified |
| Settled | one posting; due dates cross years | source-verified |
| Repeatable | second pass does not re-post | source-verified |

## Complete trace

Night order in `finance-system.ts`/`finance/lending-night.ts` accrues interest and sweeps/settles term loans and emergency-micro charges; automatic line draws and overdraft distress (`credit.ts#applyOverdraftDistress`) are wired. No source-verified finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`. Historical stage analysis above is retained; no runtime probe was run.
