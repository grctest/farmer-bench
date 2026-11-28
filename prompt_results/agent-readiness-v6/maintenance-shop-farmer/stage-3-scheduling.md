# Stage 3 — Scheduling — maintenance-shop farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `schedule_maintenance` | machineId, service date | machineryToolEntries | persists a maintenance schedule with cost preview | live service caller in `createMachinerySystem` | completion notice; cash failure result | source-verified |
| `manage_shop action=due` | read action | shopToolEntries | `maintenanceDue` computes countdown | Night service pass | due list with hours remaining | source-verified |

## Complete trace

Scheduling persists a service request; `createMachinerySystem` runs the live Night service caller with `machineMaintenanceCostCents` (`machinery-system.ts:1808`). Insufficient cash returns a specific rejection and the machine stays in service; completion is posted once and named in notices. No blocker.
