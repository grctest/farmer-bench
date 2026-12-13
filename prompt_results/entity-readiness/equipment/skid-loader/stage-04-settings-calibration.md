# Stage 4 - Settings and calibration: best and worst

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Tyre calibration kind and 365-day interval | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS` (`tyres: 365`) | source-verified |
| Calibration tool resets the clock on the named machine | `src/farmbench/tools/registry/machinery-logistics.ts` (`calibrate_equipment`); `MachineState.calibrationDays` | source-verified |
| Configure persists attachment/options per unit | `src/farmbench/tools/registry/machinery-configure.ts` (`configure_machine`) | source-verified |
| Status publishes configure/installed options | `src/farmbench/tools/registry/machinery.ts` (`get_machinery_status`: `configure`, `installedOptions`) | source-verified |
| Wrong attachment refused with an actionable path | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (`WRONG_ATTACHMENT`, `IMPLEMENT_INCOMPATIBLE`, `LOADER_OVERLOAD`) | source-verified |

## Notes

- Best: correct attachment for the sub-task, tyre clock inside 365 days. Worst: mismatched attachment or stale tyre clock; the gate refuses the mismatch naming `configure_machine` as the enabling tool (see SKL-F01 for the ownership gap).
- Calibration is per machine ID; it cannot be shared across the loader and another machine.
