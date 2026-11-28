# Stage 5: payroll

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| `pay_payroll` settles integer wages before deadline | `pay_payroll` (M/A/E) | registered in labor-payroll registry | `settleWorkerPay` posts wages | Night ageing | wage seam | `get_upcoming_obligations` | ledger once | labor-payroll.ts, labor.ts#settleWorkerPay | source-verified |
| Wages and covered-hand comp premiums post separately | `pay_payroll` | premium helper live | separate ledger post | Night | comp seam | n/a | ledger | labour-management.ts#workersCompPremiumCents | source-verified |
| Partial payment state and duplicate guard | `pay_payroll` | incremental settlement | one posting per obligation | n/a | obligation seam | n/a | no double charge | labour-management.ts#PAYROLL_DEADLINE_DAYS | source-verified |
| Penalties and claims age at Night | Night pass | `payrollPenaltyNight`, workers-comp claims | posts penalty once | Night | penalty seam | notices | ledger/NAV | finance/payroll-night.ts#payrollPenaltyNight | source-verified |

## Complete source trace

Payroll settles integer wages through `settleWorkerPay`; covered-hand comp premiums and penalties are separate postings with a deadline of `PAYROLL_DEADLINE_DAYS`. Night ageing applies incremental penalties, partial payments preserve state, and retries after insufficient funds do not double-charge. Upcoming-obligations and observation reads disclose due state and enabling tools. No new finding for this stage.

## Stage findings

- No new finding.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
