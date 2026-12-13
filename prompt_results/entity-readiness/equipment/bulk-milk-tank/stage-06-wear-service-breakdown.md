# Stage 6 - Wear, service and breakdown

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Wear per operating cycle | `src/farmbench/engine/machinery.ts#applyMachineWear` (called from the tank/milking path) | source-verified |
| Condition degrades cooling | `#machineWorkRateFactor` consumed in `src/farmbench/engine/dairy-operations.ts#bulkTankCoolerCapacityCPerTick` | source-verified |
| Grounding below 40 blocks service | `#machineGrounded`, `#GROUNDED_CONDITION`; `#bulkTankServiceable` | source-verified |
| 100 h / 500 km service clocks | `#machineHoursUntilService`, `#machineServiceOverdue`; `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | source-verified |
| Maintenance 2% of value + 12,000 c | `#machineMaintenanceCostCents` | source-verified |
| Breakdown hazard and 0.6 cap | `#breakdownHazard`, `#machineBreakdownProbability` | source-verified |
| Out-of-service 2/5 days | `machinery-system.ts#createMachinerySystem`; `#readyTickAfterDays` | source-verified |

## Notes

- Condition does reach cooling math through `machineWorkRateFactor` (1 at >=70, 0.8-0.9 at 40-69, 0 below the grounding line), so a degraded tank cools less well.
- No runtime breakdown was probed.
