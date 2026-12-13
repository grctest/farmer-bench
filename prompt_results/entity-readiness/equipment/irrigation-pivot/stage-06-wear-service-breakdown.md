# Stage 6 - Wear, service and breakdown

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| 100 h / 500 km service clocks | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM`, `#machineHoursUntilService`, `#machineServiceOverdue` | source-verified |
| Maintenance 2% of value + 12,000 c | `#machineMaintenanceCostCents` | source-verified |
| Breakdown hazard and 0.6 cap | `#breakdownHazard`, `#machineBreakdownProbability` | source-verified |
| Out-of-service 2/5 days, pauses bound orders | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` breakdown branch; `#readyTickAfterDays` | source-verified |
| Recovery | `src/farmbench/tools/registry/machinery.ts` (`schedule_maintenance`); `#runScheduledMaintenance` | source-verified |
| Night service resets clocks | `#runScheduledMaintenance` | source-verified |

## Notes

- A pivot accrues engine hours only when a bound irrigation order progresses; the service clocks are per machine and persist across seasons.
- During a dry spell a breakdown pauses the irrigation order and requires `repair_machine`/`schedule_maintenance` before water resumes.
- No runtime breakdown was probed.
