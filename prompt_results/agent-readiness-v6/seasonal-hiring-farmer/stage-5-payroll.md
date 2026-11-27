# Stage 5: payroll

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| pay_payroll tool | pay_payroll | labor-payroll.ts:15; order 49.9; M/A/E | `settleWorkerPay` and workers-comp premium | n/a | worker pay seam | partial-payment state in result | wages + comp ledger | laborPayrollToolEntries, labor.ts:169 | source-verified |
| Deadline and penalties | get_upcoming_obligations | `PAYROLL_DEADLINE_DAYS` 7 | `payrollPenaltyCents` compounds; `payrollPenaltyNight` in finance-system.ts | Night finance | obligation seam | deadline alerts | penalty posting | labour-management.ts:578,776, payroll-night.ts:19 | source-verified |
| Workers comp | get_worker_performance | `workersCompPremiumCents`/`workersCompClaimCents` | Called by labor-system.ts and labor-payroll.ts | Night | comp seam | notice | premium/claim cash | labour-management.ts:792,804 | source-verified |
| Retry after insufficient funds | pay_payroll | Partial payment accepted | `settleWorkerPay` preserves accrued state | Night re-age | no duplicate charge | code with enabling tool | balanced ledger | labor.ts:169, ledger.ts:141 | source-verified |

## Complete source trace

`PAYROLL_DEADLINE_DAYS` is 7 and penalties compound as `(1+rate)^days - 1` (`lat.md/machinery-labor.md:45`). `payrollPenaltyNight` is wired into `createFinanceSystem`, so ageing happens at Night. Premiums and claims post through the ledger, and partial payment state is preserved by `settleWorkerPay`. Cash reconciliation uses `accountBalanceCents` (90 external callers).

## Stage findings

- No additional stage-specific finding beyond the ranked list.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
