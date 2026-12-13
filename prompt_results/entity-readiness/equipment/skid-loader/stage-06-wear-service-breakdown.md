# Stage 6 - Wear, service and breakdown

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| 100 h / 500 km service clocks | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM`, `#machineHoursUntilService`, `#machineServiceOverdue` | source-verified |
| Maintenance 2% of value + 12,000 c | `#machineMaintenanceCostCents` | source-verified |
| Breakdown hazard and 0.6 cap | `#breakdownHazard`, `#machineBreakdownProbability` | source-verified |
| Breakdown sets out-of-service, 2 days (5 if condition < 20), pauses bound orders | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` breakdown branch; `#readyTickAfterDays` | source-verified |
| Recovery | `src/farmbench/tools/registry/machinery.ts` (`schedule_maintenance`); `#runScheduledMaintenance` | source-verified |
| Night service resets the clocks | `#runScheduledMaintenance` (`lastServiceEngineHours`, `odometerKm: 0`) | source-verified |

## Notes

- A construction job that breaks the loader pauses its work order; `repair_machine`/`schedule_maintenance` are the recovery tools surfaced in the breakdown notice.
- The odometer accumulates every Night in every ruleset (`#applyMachineOdometer`), so the 500 km clock is not realism-only.
- No runtime breakdown was probed.
