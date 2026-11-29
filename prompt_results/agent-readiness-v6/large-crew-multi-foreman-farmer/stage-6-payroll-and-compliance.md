# Payroll and compliance — large-crew multi-foreman farmer

**Verdict: Partially functional — penalty markers not disclosed in status (CRE-04).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `pay_payroll`, `set_workers_comp`, `file_labour_compliance`, `get_labour_compliance_status` | registries live | source-verified |
| Wages | `settleWorkerPay`, withholding, withheld pay | live | source-verified |
| Comp | premium/claims (`labour-management.ts`), penalties | live | source-verified |
| Penalty Night | `payrollPenaltyNight` (`finance/payroll-night.ts`), markers `labour_filing_unfiled:<year>:<id>` | live but hidden in status (CRE-04) | source-verified |
| PPE | `buyPPE`, filing deadlines, once-per-year follow-ups | live | source-verified |

## Trace

Payroll, comp, PPE and filings post once with seven-day deadlines, but an agent can see a filing as current while a penalty has posted (CRE-04 Medium).

## How to fix

Expose `assessedPenaltyCents` and `lastPenaltyNight` in `get_labour_compliance_status` from the penalty Night markers.
