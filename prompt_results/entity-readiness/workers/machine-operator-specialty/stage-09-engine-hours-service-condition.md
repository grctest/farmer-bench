# Engine hours, service intervals and condition.

## Scope

Verify every machine operation accrues engine hours and that a 100 h service interval triggers a real service requirement, with condition bands decaying through use. Check that condition below 40 grounds the machine, that overdue service raises breakdown risk or blocks binding, that service cost and downtime are posted and observable, and that the agent can see hours-to-service and condition before committing an operator to a long day.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
|---|---|---|---|
| Exposed | `machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS` (100), `GROUNDED_CONDITION` (40), `schedule_maintenance`, `repair_machine` | source-verified | Pass |
| Reachable | service due detected by `machineServiceOverdue`; `schedule_maintenance` requires it | source-verified | Pass |
| Executed | `machinery-system.ts` Night pass accrues `engineHours` and `applyMachineWear`, runs `runScheduledMaintenance` | source-verified | Pass |
| Effective | condition < 40 grounds (`machineGrounded` → `MACHINE_OUT_OF_SERVICE`); overdue service → `DUE_SERVICE` refusal; maintenance restores condition + resets clocks and debits cash | source-verified | Pass |
| Observable | `workOrderGateView` publishes `machineHoursUntilService`/`machineServiceDue`; `SERVICE_DUE` notice | source-verified | Pass |
| Settled | `repair_machine` / maintenance posts `repairs` debit to ledger; `scoreFarmRun` values resale | source-verified | Pass |

## Trace

- Every operating tick adds hours and wear to the working machine and its bound
  implement (`applyMachineWear`, `engineHours += hours`), weather/fouling
  multipliers included.
- `machineHoursUntilService` returns `100 - (engineHours - lastServiceEngineHours)`;
  `machineServiceOverdue` also checks the 500 km odometer.
- `machineCapabilityVerdict` refuses overdue service (`DUE_SERVICE`) and grounded
  machines (`MACHINE_OUT_OF_SERVICE`, condition < 40), with enabling tools.
- `runScheduledMaintenance` charges `machineMaintenanceCostCents` and resets
  `lastServiceEngineHours` / `odometerKm`; insufficient cash defers with a notice.
- Breakdown probability (`breakdownHazard`) rises with condition loss and
  overdue hours (`machineryNeglectUpliftPct`), but **not operator skill** (F-01).

## Outcome

**Functional (source-verified).** Engine-hour service clock, grounding,
condition decay, maintenance debit and hours-to-service readout are all live.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: functional
