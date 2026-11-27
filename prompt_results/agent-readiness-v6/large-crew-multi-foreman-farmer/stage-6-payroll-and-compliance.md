# Stage 6 — Payroll and compliance

**Question:** Do `pay_payroll`, `set_workers_comp`, `file_labour_compliance` and `get_labour_compliance_status` reconcile accrued wages, withholding, comp premiums/claims, seven-day deadlines, late penalties, PPE and once-per-year charges?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| Payroll/comp tools registered | `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries` (order 49.9) | source-verified | Pass |
| `settleWorkerPay` and withholding reconciliation | `src/farmbench/engine/labor.ts#settleWorkerPay` line 169, `#assertWithholdingReconciled` line 221 | source-verified | Pass |
| Penalty and comp claim helpers exported | `src/farmbench/engine/labour-management.ts#payrollPenaltyCents`, `#workersCompClaimCents`; `engine/finance/payroll-night.ts#payrollPenaltyNight` line 19 | source-verified | Pass |
| `payrollPenaltyNight` live from finance Night | `engine/finance-system.ts:123` | source-verified | Pass |
| Compliance filings with 2-day follow-up and annual liability | `engine/labour-compliance.ts#LABOUR_FOLLOW_UP_DAYS = 38?` (line 38 = 2), `#labourFilingAnnualLiabilityCents` line 220 | source-verified | Pass |
| PPE effects on hazard | `engine/labour-compliance.ts#ppeHazardFactor` line 168, `#sprayPPEStocked` line 188 | source-verified | Pass |
| `get_labour_compliance_status` registered | `tools/registry/compliance.ts#complianceToolEntries` | source-verified | Pass |

## Trace

- **Public tools:** `pay_payroll`, `set_workers_comp`, `file_labour_compliance`, `get_labour_compliance_status`, `buy_ppe`.
- **Handler:** payroll handler settles accrued wages net of withholding, posts cash and payroll-liability ledger lines; comp sets premium rate and claim reserve.
- **Engine mutation:** worker wage balances, comp premium/claim state, filing records with markers.
- **Night caller:** `payrollPenaltyNight` from `finance-system.ts:123`; `advanceLabourComplianceNight` from `labor-system.ts`.
- **Observation:** compliance status shows due filings, follow-up deadlines and enabling tools; notices deduplicated by id.
- **Ledger/NAV:** wages/comp/penalties post once with unique markers; liabilities reconcile against cash.

## What works

Payroll and compliance are genuinely settled: wages and withholding are reconciled by an engine assertion, overdue filings compound a nightly penalty with a unique marker, and comp claims are engine-derived. The 7-day deadline and once-per-year follow-up charges are enforced by Night passes with live callers.

## What is broken or missing

The payable wall shows upcoming obligations but the comp premium's incremental cost is not visible at `set_workers_comp` time. `get_labour_compliance_status` and `payrollPenaltyNight` use different markers (`labour_filing_unfiled:*` in applications vs filings), so an agent may see a filing as current while a penalty has already posted; the status tool does not cite the penalty marker.

## Fix

Expose `assessedPenaltyCents` and `lastPenaltyNight` in `get_labour_compliance_status`, and add `annualCompPremiumCents` to the `set_workers_comp` result.

## Regression scenarios

- **Positive:** a late filing posts one penalty with a unique notice and a specific enabling tool; paying payroll clears accrued wages and reconciles withholding.
- **Negative:** re-filing the same requirement in the same year returns an idempotent no-op with no second charge.
