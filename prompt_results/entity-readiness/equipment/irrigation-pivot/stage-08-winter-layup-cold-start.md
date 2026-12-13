# Stage 8 - Winter lay-up and cold start

**Verdict: Partially functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| `winterise_irrigation` tool, deadline day 280 | `src/farmbench/tools/registry/field-work.ts` (`winterise_irrigation`); `src/farmbench/engine/water-rights.ts#WINTERISATION_DEADLINE_DAY`, `#winterisationStatus` | source-verified |
| Winterisation fee 6,000 c posted once per year | `src/farmbench/engine/water-rights.ts#WINTERISATION_COST_CENTS`; `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` | source-verified |
| Missed deadline + freeze bursts pipes | `water-rights.ts#burstPipeOutcome` (overdue + coldSnap); `agronomy-field-weather.ts` Night pass; `#BURST_PIPE_REPAIR_COST_CENTS` | source-verified |
| Deadline observable before it closes | `winterisationStatus` (`dueDay`, `overdue`), status views | source-verified |
| Lay-up 8,500 c and Night pass | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS`, `#applyMachineLayUp` | source-verified |
| Cold-start risk 0.25 | `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `#COLD_START_UPSET_PCT` | source-verified |
| Cold exposure persisted | `#machineColdExposureLossPct`; `#applyMachineColdExposure` | source-verified |

## Findings

- **PIV-F01 (Medium)**: `createWinteriseIrrigationWorkOrder` requires only that the field has an irrigation system (water right or tracked pivot). When no `machineId`/`operatorId` is supplied it marks the order complete, stamps `winterisedYearIndex/Day` and posts 6,000 c - with no delivered-pivot binding and no check of the pivot's `winterise_irrigation` capability. The pivot machine's own winterisation capability is therefore not enforced, and the machine-side readiness notice is explicitly "advisory only, no gate applied" (`src/farmbench/engine/machinery-system.ts#publishCalibrationReadinessAdvisories`). The burst consequence is field-level and does fire.
- **PIV-F04 (Low)**: no hard six-exposure annual cap; loss attenuates by `coldExposureCount`.
- **PIV-F05 (Low)**: `applyMachineLayUp` hard-codes `automatic = true`, making its `layUpRequested` branch unreachable.
