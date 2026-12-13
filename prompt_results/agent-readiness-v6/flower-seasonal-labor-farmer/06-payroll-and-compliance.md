# Stage 6 - Payroll and compliance

Persona: flower seasonal-labor farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Payroll is a single debit | source-verified | `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries` (`pay_payroll`); `src/farmbench/engine/labor-system.ts#payrollDepositCents` | Second call cannot move cash again |
| Late payroll penalty | source-verified | `src/farmbench/engine/labor-management.ts#payrollPenaltyCents`; `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` | Compounds `(1+rate)^days - 1` |
| Labour filings | source-verified | `file_labour_compliance` tool; `advanceLabourComplianceNight` | Deadline-driven |
| Workers' comp | source-verified | `set_workers_comp`; `src/farmbench/engine/labour-management.ts#workersCompFarmCostCents` | Premium + claim cost |
| Deadline alerts | source-verified | `src/farmbench/engine/observe-alerts.ts`; `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | Payables wall |
| Payroll deadline | source-verified | `src/farmbench/engine/labour-management.ts#PAYROLL_DEADLINE_DAYS` (7) | Late penalty after |
| Wage accrual at Night | source-verified | `src/farmbench/engine/labor-system.ts#createLaborSystem` | `wagesPayableCents` |

## Trace

- Public tool/action + schema: `pay_payroll`, `file_labour_compliance`, `set_workers_comp`.
- Registration/availability: labor/payroll/compliance groups.
- Handler: payroll and compliance handlers.
- Engine mutation: cash and payables; compliance records.
- Scheduler/Night: payroll penalty; compliance pass.
- Persisted state/invariants: payroll deadlines and assessed penalties preserved until paid.
- Observation/alert: deadlines and fines.
- Ledger/NAV: fines to `fines`/`cash`; wages payable is a liability.
- Repeatability: weekly payroll.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: fully functional (source-verified).
