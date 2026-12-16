# Stage 6 - Payroll and compliance

Goal: wages, withheld pay, comp premiums/claims, seven-day deadlines, late penalties, PPE, and once-per-year follow-up charges execute for a large crew without duplicate postings or notice-id collisions.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `pay_payroll`, `set_workers_comp`, `file_labour_compliance`, `get_labour_compliance_status` | committed-artifact |
| Reachable | pass | needs employed hands and cash; payroll is the single cash debit | committed-artifact |
| Executed | pass | `payrollPenaltyNight` posts a one-time unfiled fine plus an incremental late-pay charge (cumulative minus assessed) | committed-artifact |
| Effective | pass | `PAYROLL_DEADLINE_DAYS` 7; `payrollPenaltyCents` compounds `(1+rate)^days - 1`; comp claims post to insurance/cash | committed-artifact |
| Observable / recoverable | pass | `get_labour_compliance_status` publishes `unfiledMarkers` and `chargedUnfiledPenaltyCents` (resolved CRE-04) | committed-artifact |
| Settled / durable | pass | second `pay_payroll` cannot move cash again; same-day payroll draws down `payAccruedCents` so Night cannot bill twice | committed-artifact |

## Trace

- Tools: `pay_payroll`, `set_workers_comp`, `file_labour_compliance`, `get_labour_compliance_status`.
- Owner symbols: `src/farmbench/engine/labor.ts#settleWorkerPay`; `src/farmbench/engine/labour-management.ts#payrollPenaltyCents`, `#workersCompClaimCents`; `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight`; `src/farmbench/engine/labor-system.ts#createLaborSystem`.
- Night caller: payroll night pass.
- Invariants: worker seam bounds; non-negative pay.
- Ledger/NAV: wages payable, cash, insurance.

## Findings

None confirmed. Labour filing deadlines and penalties are published (60/120/90 days; 1,500/2,000/2,000 cents per day with caps).
