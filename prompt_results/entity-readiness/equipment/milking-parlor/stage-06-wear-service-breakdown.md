# Stage 6 - Wear, service and breakdown

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Wear per milking | registry-livestock (`applyMachineWear` with milking hours, cold factor, weather) | source-verified |
| Work-rate factor slows a worn parlor | `src/farmbench/engine/machinery.ts#machineWorkRateFactor` consumed in `src/farmbench/engine/livestock-tick-helpers.ts` (`parlorCondition`) | source-verified |
| Grounding below 40 blocks milking | `#machineGrounded`, `#GROUNDED_CONDITION`; registry-livestock (`MACHINE_OUT_OF_SERVICE`) | source-verified |
| 100 h / 500 km service clocks | `#machineHoursUntilService`, `#machineServiceOverdue`; `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | source-verified |
| Maintenance 2% of value + 12,000 c | `#machineMaintenanceCostCents` | source-verified |
| Breakdown hazard and 0.6 cap | `#breakdownHazard`, `#machineBreakdownProbability` | source-verified |
| Out-of-service 2/5 days pauses milking | `machinery-system.ts#createMachinerySystem`; `#readyTickAfterDays` | source-verified |

## Notes

- The parlor condition reaches milk output through `machineWorkRateFactor`, so condition 60 yields materially less milk than 90 (0.8-0.9 vs 1) - the prompt's condition-response claim is wired.
- No runtime breakdown was probed.
