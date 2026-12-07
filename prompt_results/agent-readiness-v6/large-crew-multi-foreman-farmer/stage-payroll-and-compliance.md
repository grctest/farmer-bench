# Stage 6 — Payroll and compliance

Tools: `pay_payroll`, `set_workers_comp`, `file_labour_compliance`, `get_labour_compliance_status`, `buy_ppe`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `get_labour_compliance_status` (`tools/registry/compliance.ts:927`); payroll tools in `laborToolEntries` |
| Reachable | PASS | Owner/cash gated |
| Executed | PASS (source) | `settleWorkerPay` (`engine/labor.ts:351`), `payrollPenaltyCents` (`labour-management.ts:776`), `workersCompClaimCents` (`:804`), `payrollPenaltyNight` (`finance/payroll-night.ts:19`) |
| Effective | PASS | Withholding, comp premium/claims, compounding late penalty |
| Observable | PARTIAL | Status omits charged unfiled penalties (CRE-04) |
| Settled/durable | PASS | Night penalty posts incremental against high-water mark (`payroll-night.ts:105-177`) |
| Repeatable/economical | PARTIAL | No fixed-seed reconciliation |

## Trace
- Tool/schema: filing id, payroll, comp.
- Registration/availability: compliance group entries.
- Handler: `file_labour_compliance`, `pay_payroll`.
- Engine mutation: `settleWorkerPay`; `labourCompliance` filings.
- Scheduler/Night caller: `payrollPenaltyNight` runs sixth in Night order (`payroll-night.ts:6`).
- Persisted state/invariants: `programsState.applications` markers `labour_filing_unfiled:<year>:<id>` (`payroll-night.ts:35`, `labour-compliance.ts:406`); `compliance.obligations`.
- Observation/alert: `LABOUR_FILING_UNFILED` notice (`payroll-night.ts:73-85`); `observe-alerts.ts:3227` exposes unfiled markers.
- Ledger/NAV: fines/cash postings (`payroll-night.ts:48-68`, `labour-compliance.ts:388-390`).
- Evidence class: source-verified.
- Finding: `get_labour_compliance_status` data (`compliance.ts:933-955`) returns requirements, filings, ppe, allocation, hazard factor and liability previews only; it does not return the `labour_filing_unfiled` markers or `obligations` already charged. CRE-04.
