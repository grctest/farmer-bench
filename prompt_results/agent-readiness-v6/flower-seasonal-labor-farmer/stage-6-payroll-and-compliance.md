# Stage 6 — Payroll and compliance

**Verdict: partially functional.** Payroll, premiums and penalties settle; the never-filed obligation is under-charged.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `pay_payroll`, `file_labour_compliance`, `set_workers_comp` | source-verified |
| Reachable | pass | positive wages payable; filing ids; comp flag | source-verified |
| Executed | pass | `payrollDepositCents` (`labour-management.ts:91`), `payrollPenaltyCents` (770), `workersCompFarmCostCents` (825), `advanceLabourComplianceNight` (`labour-compliance.ts:376`) | source-verified |
| Effective | partial | 7-day deadline and incremental penalties are real; the unfiled obligation is charged once and frozen (prompt 83 LC-1) | source-verified |
| Observable | pass | `PAYROLL_LATE_PENALTY`, `LABOUR_FILING_OVERDUE`, `LABOUR_FILING_UNFILED`, PPE alerts | source-verified |
| Settled/durable | pass | one posting per obligation; high-water mark clamps after payment | source-verified |

## Trace

- Engine: `payrollPenaltyNight` (`finance/payroll-night.ts:19`), `advanceLabourComplianceNight` (`labour-compliance.ts:376`), `payrollDepositCents`, `payrollPenaltyCents`, `workersCompFarmCostCents`.
- Tools: `laborPayrollToolEntries`, `complianceToolEntries`.
- Persisted state: wages payable, due day/year, overdue days, assessed penalty, filing records, obligations.
- Ledger/NAV: wages and premium debits, cash credit, fines.

## Notes

Workers'-comp cost splits by coverage: covered hands pay the deductible, uncovered the full claim. Deadline alerts exist for payroll and filings. The shared defect is LC-1 in prompt 83, not resolved here.
