# Stage 6 - Payroll and compliance

Question: do payroll, workers' comp, labour filings and status reconcile accrued wages, withholding, comp premiums/claims, seven-day deadlines, late penalties, PPE effects and once-per-year follow-up charges?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Pay payroll | `pay_payroll` | labor registry | `src/farmbench/tools/registry/labor.ts` |
| Worker pay settlement | engine | `settleWorkerPay` | `src/farmbench/engine/labor.ts` (per prompt) |
| Wages payable | state | `labour.wagesPayableCents` | `src/farmbench/engine/state/types.ts` |
| Payroll penalty | engine | `payrollPenaltyCents` | `src/farmbench/engine/labour-management.ts`; `payroll-night.ts:101`, `:167` |
| Penalty Night | finance pass | `payrollPenaltyNight` | `src/farmbench/engine/finance/payroll-night.ts`; `finance-system.ts:175` |
| Workers' comp premium | `set_workers_comp` | comp premium setting | `src/farmbench/tools/registry/labor.ts` |
| Workers' comp claim | engine | `workersCompClaimCents` | `labor-system.ts:1040` |
| File compliance | `file_labour_compliance` | filing markers | `src/farmbench/tools/registry/compliance.ts`; `labour-compliance.ts:421` |
| Compliance status | `get_labour_compliance_status` | requirements, filings, PPE, unfiled markers, liabilities | `src/farmbench/tools/registry/compliance.ts:995-1020` |
| Unfiled marker | Night | `labour_filing_unfiled:<year>:<id>` | `payroll-night.ts:35`; `labour-compliance.ts:421` |
| Marker visibility | status + observation | surfaced | `compliance.ts:1006-1012`; `observe-alerts.ts:3784-3786` |
| PPE | `buy_ppe` | `buyPPE` | `src/farmbench/engine/labour-compliance.ts` |
| Labour reserve | observation | bond and on-call head | `observe-alerts.ts:3791-3810` |

## What works

- Payroll penalties are computed from filed obligations and overdue days, posted at Night, and the cumulative penalty is stored so a retry cannot double-charge (`payroll-night.ts:90-170`).
- Workers' comp claims are priced in the labour Night pass, and the labour compliance status publishes requirements, filings, PPE allocation, obligations and the unfiled markers with their charged amounts.
- The unfiled-penalty markers written at Night are now visible to the agent in both the compliance tool and the observation, so a penalty cannot silently accumulate.
- PPE has a hazard-factor readout and an allocation in status.

## What is broken or missing

- **Withholding/failed-review wage holds were not traced** into the payroll posting; only the penalty path was read.
- **PPE's effect on injury outcomes** was not traced (stage 3).
- **Workers' comp premium vs claim settlement parity** was not traced end to end.
- **Seven-day deadlines** are in `LABOUR_FILING_REQUIREMENTS`; the exact deadline arithmetic was not opened.

## Verdict for this stage

Partially functional: penalties and filings are real, once-only, and observable; withholding and PPE/comp effects remain untraced.

## Fixes

- Add tests for one full payroll year: accrual -> pay -> overdue penalty -> filing -> no second charge.
- Trace comp premium to claim payout.

## Regression scenarios

- Positive: an unfiled requirement posts one penalty, the marker appears in status, and filing stops further charges.
 - Negative: re-running the Night pass does not post the same penalty twice.
