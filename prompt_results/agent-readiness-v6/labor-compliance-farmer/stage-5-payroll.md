# Stage 5: Payroll — labour-compliance farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — partial payments, comp premium and once-only wage settlement are live; penalty is incremental but one component duplicates the filing charge (F1).

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Partial payments bounded | `amountCents` integer 0<amount<=wagesPayable `labor-payroll.ts:35-49`; aliases `amountCents/amount_cents` `:38` | source-verified | pass |
| Workers-comp premium | `coveredShare` priced by `workersCompPremiumCents` `labour-payroll.ts:84-93` (owner `labour-management.ts:792`) | source-verified | pass |
| 7-day deadline | `PAYROLL_DEADLINE_DAYS=7` `labour-management.ts:578`, used `labor-system.ts:1170` | source-verified | pass |
| Once-only settlement | `settleWorkerPay` `labor.ts:169-209` zeroes accrued and records `lastSettledPayCents`; review withholding `:177-181` | source-verified | pass |
| Penalty night | `payrollPenaltyNight` `finance/payroll-night.ts:19`, cumulative minus assessed `:101-110`, called `finance-system.ts:123` | source-verified | pass |
| Unpaid wage liability in NAV | `scoring.ts:112,1178` treats wagesPayable as payable until `pay_payroll` | source-verified | pass |

## Complete trace
- **Tools**: `pay_payroll` (labor, M/A/E) posts labor debit/cash credit + separate insurance premium `:102-137`.
- **Ledger/NAV**: wages prepaid via labour account; NAV obligations include unpaid wages; no double count verified.
