# Stage 6 — Payroll and compliance — flower seasonal-labor farmer

Verdict: **Functional (source-only)**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `pay_payroll`, `file_labour_compliance`, `set_workers_comp` | `tools/registry/labor.ts#laborToolEntries`, `tools/registry/compliance.ts` | single registrations | source-verified |
| Effective | payroll | `engine/labour-management.ts#payrollDepositCents`, `#payrollPenaltyCents` | deposit/penalty from state | source-verified |
| Effective | workers' comp | `engine/labour-management.ts#workersCompFarmCostCents`, `advanceLabourComplianceNight` | comp cost and Night filing pass live | source-verified |
| Observable | alerts | `engine/observe-alerts.ts#crewPayRampProjection`, `domainObservationAlerts` | filing/PPE deadline alerts | source-verified |

## Trace

- **Exposed / reachable:** payroll/compliance tools are available.
- **Executed / effective:** deposits, penalties and comp costs post from state; Night advances filings.
- **Settled / repeatable:** no runtime replay.

## Gaps

- None specific to this stage; payroll is separate from the (missing) per-cut charge (SL-04).

## Verdict rationale

Payroll and compliance are source-complete and live; qualified as source-only.
