# Stage 6 - Wear, service and breakdown

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Wear per mix event | `mix_tmr` (`applyMachineWear` with `hours: mixingHours`, `wearFactor`, `weather`) | source-verified |
| Work-rate factor slows a worn machine | `src/farmbench/engine/machinery.ts#machineWorkRateFactor`; `mix_tmr` uses the machine's condition for the mix duration | source-verified |
| Grounding below 40 | `#machineGrounded`, `#GROUNDED_CONDITION`; `mix_tmr` refusal (`wagon is grounded or broken`) | source-verified |
| 100 h / 500 km service clocks | `#machineHoursUntilService`, `#machineServiceOverdue`; `mix_tmr` refuses overdue service | source-verified |
| Maintenance 2% of value + 12,000 c at Night | `#machineMaintenanceCostCents`; `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | source-verified |
| Breakdown hazard and 0.6 cap | `#breakdownHazard`, `#machineBreakdownProbability` | source-verified |
| Breakdown -> out-of-service 2/5 days, pauses orders | `machinery-system.ts#createMachinerySystem`; `#readyTickAfterDays` | source-verified |
| Recovery | `src/farmbench/tools/registry/machinery.ts` (`schedule_maintenance`) | source-verified |

## Notes

- The mix handler charges wear in cash (`wearPoints x 100` cents to `repairs`) and persists hours/condition, so wear is not only a status figure.
- An overdue service blocks `mix_tmr` until `schedule_maintenance` runs at Night - a real gate, not a notice.
- No runtime breakdown was probed.
