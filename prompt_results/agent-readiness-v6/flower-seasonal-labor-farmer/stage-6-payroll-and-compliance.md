# Stage 6 — Payroll and compliance (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Payroll, workers' compensation, and labour filings post once with deadline alerts.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| payroll | `pay_payroll`, `labour-management.ts#payrollDepositCents`, `payrollPenaltyCents` | source-verified | supported |
| workers' comp | `set_workers_comp`, `workersCompFarmCostCents` | source-verified | supported |
| labour filing / night | `file_labour_compliance`, `advanceLabourComplianceNight` | source-verified | supported |
| deadline alerts | `domainObservationAlerts` (`observe-alerts.ts`) | source-verified | supported |
| ledger posting | `postLedgerEntry`, `scoreFarmRun` | source-verified | supported |

**Trace:** payroll/compliance actions → ledger deposit/penalty/comp charges → Night settlement → deadlines in observation. Late filings and missing PPE emit specific alerts with enabling tools.

**Verdict: supported (no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: SL-04 resolved — real per-cut `labor`/`cash` posting. Current symbols: `applyFlowerHarvestCompletion` (Flower cut labour line), `setStandingDuty`, `handHarvestLabourRequirementForCrop`, `workerSkillFactor`. Historical stage analysis above is retained.
