# Stage 6 — Machinery

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_contractor_market`, `buy_machine`, `lease_machine`, `hire_contractor`, `lay_up_machine`, `buy_automation`, `service_automation`, `get_automation_status`, `report_grid_outage`, `get_power_status`, `refuel_generator` — one entry each (source-verified) |
| Reachable | Pass | Catalog machines/automation, cash, contractor standing, power/service prerequisites (source-verified) |
| Executed | Pass | `buyMachine` (`equipment-acquisition.ts:53`), `bookContractor` (`contractor-capacity.ts:352`), `buyAutomationAsset`/`serviceAutomationAsset` (`automation-assets.ts`) (source-verified) |
| Effective | Pass | `capacityResourcesForState` (`scheduler/capacity.ts:194`) has live scheduler, activation and observation callers (source-verified) |
| Observable/recoverable | Pass | `get_contractor_market`, `get_automation_status`, outage/fuel notices (source-verified) |
| Settled/durable | Pass | `machineryLeaseNight` (`obligations-night.ts:359`), automation/power Night passes (source-verified) |
| Repeatable/economical | Pass | Purchased/leased machines add schedulable slots for expanded acres (source-verified) |

## Trace

`buyMachine` records purchase basis, charges cash and appends a machine; `leaseMachineCostCents` (`equipment-acquisition.ts:107`) is engine-derived. `bookContractor` adds contractor capacity with cancellation recovery. `capacityResourcesForState` is called by `scheduler/index.ts:620,1854`, `registry-work-order-activation.ts:151`, `herd-work.ts:114` and `observe-views.ts:3080`, so added machinery/crew becomes real schedulable capacity. `advancePowerNight` and `advanceInfrastructureNight` run through `automation.ts:638,383`. No runtime probe was run.
