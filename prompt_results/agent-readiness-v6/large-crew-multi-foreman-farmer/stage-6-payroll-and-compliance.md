# Stage 6 — Payroll and compliance — large-crew farmer

**Verdict: Partially functional. Evidence: source-verified.**

`pay_payroll`, `set_workers_comp`, `file_labour_compliance` and `get_labour_compliance_status` must reconcile accrued wages, withheld pay, comp premiums/claims, seven-day deadlines, late penalties, PPE effects and once-per-year follow-up charges.

## Evidence matrix

| Gate | Symbol / action | Current source | Evidence |
|---|---|---|---|
| Exposed | `pay_payroll`, `set_workers_comp`, `file_labour_compliance`, `get_labour_compliance_status` | labor/compliance groups registered | source-verified |
| Wages | `engine/labor.ts#settleWorkerPay`, `#failedReviewWithholdingCents` | one posting per worker-day; withholding now disclosed | source-verified |
| Penalty | `engine/labour-management.ts#payrollPenaltyCents`, `#workersCompClaimCents`, `engine/finance/payroll-night.ts#payrollPenaltyNight` | Night pass wired via `finance-system.ts` | source-verified |
| Markers | `labour_filing_unfiled:<year>:<id>` | used by penalty Night; compliance status reads filing records only | source-verified (CRE-04) |
| PPE | `engine/labour-compliance.ts#buyPPE` | safety coverage effect | source-verified |

## Trace

- **Exposed / reachable:** all payroll/compliance tools registered and gated on employed workers.
- **Executed / effective:** wages, withheld pay, comp premium/claims and penalties post in Night without duplicate notices.
- **Observable / recoverable:** filing deadlines are published, but an already-assessed penalty is not shown in compliance status (CRE-04).
- **Settled / durable:** once-per-year follow-up charges deduplicated; ledger reconciles.
- **Repeatable:** repeat filings are idempotent; guard paths fail safely.

## What works
Payroll penalty Night pass is wired; wages and withholding reconcile.

## What is broken or missing
CRE-04 (Medium) — `get_labour_compliance_status` can show a filing as current while a penalty has posted under a separate marker.

## How to fix
Expose `assessedPenaltyCents` and `lastPenaltyNight` in `get_labour_compliance_status`, reading the `labour_filing_unfiled:<year>:<id>` markers used by `engine/finance/payroll-night.ts#payrollPenaltyNight`.
