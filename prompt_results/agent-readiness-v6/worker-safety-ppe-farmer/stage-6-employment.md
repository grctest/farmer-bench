# Stage 6 - Employment (filings, payroll, workers comp)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `file_labour_compliance`, `pay_payroll`, `get_labour_compliance_status` in `laborToolEntries`/`laborPayrollToolEntries`. |
| Reachable | pass | Filing ids come from `LABOUR_FILING_REQUIREMENTS`; payroll requires cash and employed workers. |
| Executed | pass | `src/farmbench/engine/labour-compliance.ts#fileLabourFiling` records evidence and prices lateness; `#advanceLabourComplianceNight` runs the follow-up at Night; `pay_payroll` settles wages and premium. |
| Effective | pass | Late filings accrue the published daily penalty; `src/farmbench/engine/labour-management.ts#workersCompPremiumCents` prices payroll coverage and `#workersCompClaimCents` prices an uncovered claim. |
| Observable / recoverable | pass | `complianceRequirements` publishes `labour:<filingId>` rows with due day, status and enabling tool. |
| Settled / durable | pass | Filings and payroll post once through the ledger; records bounded at 30 filings / 12 PPE lines.
| Repeatable / economical | pass (technical) | Each year re-opens the filing obligations. |

## Trace

- Tools: `file_labour_compliance {filingId}`, `pay_payroll`, `get_labour_compliance_status`.
- Registration: `laborToolEntries`, `laborPayrollToolEntries`.
- Handler: `fileLabourFiling`; payroll handler in the same registry group.
- Engine mutation: filing records; cash/payroll postings.
- Night caller: `advanceLabourComplianceNight` from the labour Night pass.
- Persisted state/invariants: `state.labourCompliance` under the hub.
- Observation/alert: compliance requirement rows.
- Ledger/NAV: wages and premiums debit cash.
- Exact symbols: `fileLabourFiling`, `advanceLabourComplianceNight`, `workersCompPremiumCents`, `workersCompClaimCents`, `LABOUR_FILING_REQUIREMENTS`.

## Notes

No defect found in the filing mechanics. The missing *readout* of claims is stage 1 (WS-04).
