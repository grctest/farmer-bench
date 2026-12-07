# Stage 6 — Payroll and compliance

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `pay_payroll`, `file_labour_compliance`, `set_workers_comp`; verify `payrollDepositCents`, `payrollPenaltyCents`, `workersCompFarmCostCents`, `advanceLabourComplianceNight`, and deadline alerts.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | labour/compliance entries (`src/farmbench/tools/registry/labor.ts#laborToolEntries`) | source-verified |
| Reachable | Yes | requires employed workers | source-visible |
| Executed | Yes | `payrollDepositCents` (`src/farmbench/engine/labour-management.ts:91`), `payrollPenaltyCents` (line 776), `workersCompFarmCostCents` (line 831) | source-verified |
| Effective | Yes | underpayment/late filing priced; workers' comp premium posted | source-verified |
| Observable/recoverable | Yes | deadline alerts for filings and PPE | source-visible |
| Settled/durable | Yes | Night compliance advance (`advanceLabourComplianceNight`, `labour-compliance.ts:360`) | source-verified |
| Repeatable/economical | Yes | recurring payroll per phase | source-verified |

## Stage trace

- Tool/schema: payroll, labour filing, workers' comp.
- Handler: labour-management/compliance entries.
- Engine mutation: cash debit, payroll liability, filing records, workers' comp cost.
- Scheduler/Night: `advanceLabourComplianceNight`.
- Persisted state/invariants: payroll and compliance records.
- Observation/alert: deadline alerts.
- Ledger/NAV: `postLedgerEntry`; liabilities in NAV.

## Notes

The compliance layer is real and Night-called on owner-only farms through the shared pass. No flower-specific filing exists, but the persona's obligations are ordinary farm-labour obligations.

**Result: functional.**
