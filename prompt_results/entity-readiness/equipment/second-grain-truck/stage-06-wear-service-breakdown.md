# Stage 6 - Wear, service and breakdown

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Per-ID 100 h / 500 km service clocks | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM`, `#machineHoursUntilService`, `#machineServiceOverdue` | source-verified |
| Maintenance cost 2% of value + 12,000 c | `#machineMaintenanceCostCents` | source-verified |
| Breakdown hazard and 0.6 cap | `#breakdownHazard`, `#machineBreakdownProbability` | source-verified |
| Breakdown sets `outOfService` on that unit only, 2/5-day readiness, pauses its orders | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (per-machine map), `#readyTickAfterDays` | source-verified |
| Recovery | `src/farmbench/tools/registry/machinery.ts` (`schedule_maintenance`); `#runScheduledMaintenance` | source-verified |
| Odometer per machine, every Night, reset on service | `#applyMachineOdometer`, `#runScheduledMaintenance` | source-verified |

## Notes

- The breakdown roll and the out-of-service write are inside the per-machine `map`, keyed by `machine.machineId`; the first truck's state is untouched when the second breaks. Bound work orders are paused by machine ID.
- Each unit's `engineHours`, `lastServiceEngineHours` and `odometerKm` are separate persisted fields, so service clocks do not alias across the two trucks.
- No runtime breakdown was probed.
