# Stage 6 - Wear, service and breakdown

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Wear per planting event | `src/farmbench/engine/machinery.ts#applyMachineWear` (called from the planting completion path) | source-verified |
| Work-rate factor reduces acres | `#machineWorkRateFactor` consumed by the operation plan | source-verified |
| Grounding below 40 | `#machineGrounded`, `#GROUNDED_CONDITION` | source-verified |
| 100 h / 500 km service clocks | `#machineHoursUntilService`, `#machineServiceOverdue`; `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | source-verified |
| Maintenance 2% of value + 12,000 c | `#machineMaintenanceCostCents` | source-verified |
| Breakdown hazard and 0.6 cap | `#breakdownHazard`, `#machineBreakdownProbability` | source-verified |
| Out-of-service 2/5 days | `machinery-system.ts#createMachinerySystem`; `#readyTickAfterDays` | source-verified |

## Notes

- A worn planter completes fewer acres per hour through `machineWorkRateFactor`, not just a status field; below 40 it is grounded.
- No runtime breakdown was probed.
