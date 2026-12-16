# Stage 1 - Orientation (tax status, forms, obligations, finance, NAV)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_tax_status`, `get_tax_forms`, `get_upcoming_obligations`, `get_finance`, `get_nav_breakdown` are each registered once. |
| Reachable | pass | Read-only, phase `*`. |
| Executed | pass | `src/farmbench/engine/tax.ts#stateDerivedTaxPosition` derives income, deductions, tax due, prepayments and balance from persisted basis and ledger. |
| Effective | pass | Readouts and alerts use the same derived position; no caller input is needed for the default read. |
| Observable / recoverable | pass | `get_tax_forms` publishes the quarterly estimate status and year-end completion state. |
| Settled / durable | n/a | Read-only. |
| Repeatable / economical | pass | Deterministic. |

## Trace

- Tools as above.
- Registration: finance tax/filings/observe registries.
- Engine: `stateDerivedTaxPosition`, `taxableIncome`, `estimatedTaxDue`, `depreciationScheduleCents`.
- Night caller: n/a.
- Persisted state: ledger, basis markers.
- Observation/alert: tax notices and deadlines.
- Ledger/NAV: read-only.
- Exact symbols as above.

## Notes

No defect found.
