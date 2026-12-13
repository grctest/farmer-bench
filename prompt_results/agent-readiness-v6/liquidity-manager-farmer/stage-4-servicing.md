# Stage 4 - Servicing

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tools | `repay_operating_line` (`src/farmbench/tools/registry/finance.ts:473`), `refinance_loan` (`finance.ts:615-...`) |
| Phase | `M/A/E` |
| Engine | `repayOperatingLine` (`src/farmbench/engine/finance.ts:319-...`), `issueTermLoan` (`:434-511`), `accrueInterest`, `accrueTermLoanInterest` (`:512-570`), `accrueEmergencyMicroInterest` (`:571-639`), `serviceDueTermLoans` (`:640-730`), `syncDebt` (`:314-318`) |
| Night caller | `interestAccrualNight` (`src/farmbench/engine/finance/lending-night.ts:65-105`) from `createFinanceSystem` (`src/farmbench/engine/finance-system.ts`) |
| Mutation | cash, `finance.debtCents`, `finance.termLoans`, ledger interest/principal postings |
| One-time guard | term-loan default settles once per loan id (`finance.ts:660-675`) |

## Night order (source-verified)

`interestAccrualNight`:

1. line interest at a state-derived rate (rating, spread step-up, package
   spread, standing factor) - `lending-night.ts:69-88`.
2. `accrueTermLoanInterest` - `:90`.
3. `accrueEmergencyMicroInterest` - `:91`.
4. `serviceDueTermLoans` - `:92` (draws the operating line if cash is short,
   else records a default once).
5. `settleDueCreditDisbursements` - `:93`.
6. automatic line draw for negative cash, capped by available credit - `:95-105`.

`covenantsNight` then checks covenants, rolls the operating line, and applies
overdraft distress (`:145-200`).

## Reconciliation

- Repayment reports `paidCents` as `debtBefore - debtAfter` and the outstanding
  balance (`finance.ts:497-515`), so the tool cannot claim more than the engine
  paid.
- `syncDebt` is called by `release_lien`/`pledge_collateral` flows
  (`finance-credit.ts:1097`) so debt and collateral stay consistent.
- Term-loan service posts repayment and removes the loan exactly once
  (`finance.ts:700-730`).
- Due dates carry `dueYearIndex`, so year crossing is explicit
  (`requestEmergencyMicro` computes `crossesYearBoundary`,
  `finance.ts:770-800`).

## Deferral and failure

An insufficient-cash term loan draws available operating credit first; if still
short, it records a single default (rating/reputation hit, `defaultedLoanId`,
marker), observable via `get_credit_status` and recoverable through refinance or
repayment. Negative cash beyond the line triggers `applyOverdraftDistress`
(`credit.ts:579-...`).

## Stage verdict

**Fully functional (source-verified).** Accrual, service, defaults and
automatic draws post once and reconcile to cash/debt.
