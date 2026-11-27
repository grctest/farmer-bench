# Stage 4: Servicing

Trace repay, refinance, interest accrual, term-loan service, emergency-micro charges, automatic draws and overdraft distress to one principal/interest/cash reconciliation.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`repay_operating_line` (finance.ts:341), `refinance_loan` (finance.ts), Night helpers `accrueInterest`, `accrueTermLoanInterest`, `accrueEmergencyMicroInterest`, `serviceDueTermLoans`, `applyOverdraftDistress` (lending-night.ts).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Executed | lending-night.ts:86-88/165 | source-verified | Pass — live Night callers |
| Effective | finance.ts#syncDebt:273 → finance-credit.ts:918 | source-verified | Pass |
| Effective | pay_off_lien→finance-credit.ts:863-897 | source-verified | Pass |
| Settled/durable | ledger posting once | source-verified | Pass |
| Observable | termLoans/defaultedLoanId readout | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `repay_operating_line` (M/A/E), `refinance_loan` (M/A/E), `pay_off_lien` (M/A/E)
- **Registration and availability predicate:** Require outstanding debt and cash.
- **Handler / dispatcher validation & normalization:** Repayment/refinance mutate debt and cash through engine helpers.
- **Engine mutation:** `accrueInterest`, `accrueTermLoanInterest`, `accrueEmergencyMicroInterest`, `serviceDueTermLoans` and `applyOverdraftDistress` all have live Night callers (lending-night.ts:86-88/165).
- **Scheduler / Night caller:** `createFinanceSystem` Night order runs interest before sweeps (finance-system.ts:142-143).
- **Persisted state and invariants:** `syncDebt` reconciles debt once (finance-credit.ts:918).
- **Observation / alert / recovery:** Insufficient-cash deferral/failure returns specific codes.
- **Ledger / NAV settlement:** Principal/interest/cash/debt reconcile once.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
