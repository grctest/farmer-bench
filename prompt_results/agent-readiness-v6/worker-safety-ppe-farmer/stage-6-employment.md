# Stage 6 — Employment — worker-safety and PPE farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `file_labour_compliance` | filing id | complianceToolEntries | `fileLabourFiling` stamps once-per-filing with deadline logic | `advanceLabourComplianceNight` posts lateness penalties | filing deadlines observable | source-verified |
| `pay_payroll` | payroll period | labor-payroll registry | cash debit from payroll base | Night settlement | payroll deadline alerts | source-verified |

## Complete trace

Filing ids/deadlines, lateness and follow-up penalties, payroll deadlines and workers-comp premium/claim calculations (`workersCompPremiumCents`, `workersCompClaimCents`) have live Night callers and once-only markers. No blocker.
