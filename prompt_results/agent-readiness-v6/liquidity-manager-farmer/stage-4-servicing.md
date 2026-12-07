# Stage 4 — Servicing

`repay_operating_line`, `refinance_loan`, Night interest accrual, term-loan
service, emergency-micro period charges, automatic line draws, overdraft
distress.

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `repay_operating_line`/`refinance_loan` in `src/farmbench/tools/registry/finance.ts` |
| Reachable | Pass | source-verified | cash or debt required |
| Executed | Pass | source-verified | `repayOperatingLine` `src/farmbench/engine/finance.ts:319-364`; `accrueInterest` `:367-410`; `serviceDueTermLoans` `:596-` |
| Effective | Pass | source-verified | payment capped at `min(amount, debt, cash)` (`:328-332`) |
| Observable | Pass | source-verified | `get_financial_report`; distress via `applyOverdraftDistress` `src/farmbench/engine/credit.ts` |
| Settled/durable | Pass | source-verified | principal/interest posted once; due dates validated across years (`issueTermLoan` `finance.ts:417-432`) |
| Repeatable | Pass | source-verified | replay cannot exceed debt/cash |

## Trace

- Night order: `interestAccrualNight`, `settlementSweepsNight`, `covenantsNight`
  in `src/farmbench/engine/finance/lending-night.ts`, assembled by
  `createFinanceSystem` `src/farmbench/engine/finance-system.ts`.
- `accrueInterest` posts `interest` debit / `accrued_interest` credit and raises
  `debtCents` (`finance.ts:382-409`).
- Term loans: `accrueTermLoanInterest`, `accrueEmergencyMicroInterest`.
- Insufficient-cash deferral: repayment silently clamps (returns state when
  payment <= 0, `:333`) — no explicit deferral notice here; obligation/deadline
  alerts cover it (stage 6).
- Ledger/NAV: liabilities in `computeNav`; `assertLedgerBalanced`.
- Source symbols: `src/farmbench/engine/finance.ts#repayOperatingLine`,
  `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`.

Stage verdict: **fully functional** (source-verified), with a minor
observability gap on clamped repayment noted in stage 6.
