# Stage 4 - Settings and calibration: best and worst

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Per-machine calibration clock (`tyres`, 365 days) | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`; `src/farmbench/tools/registry/machinery-logistics.ts` (`calibrate_equipment`) | source-verified |
| Calibration is stored on the named machine ID | `MachineState.calibrationDays` (per-machine state) | source-verified |
| Configure is per unit | `src/farmbench/tools/registry/machinery-configure.ts` (`configure_machine`); `src/farmbench/engine/machinery.ts#checkMachineConfigure` | source-verified |
| Misconfigured unit refused with an actionable code | `checkMachineConfigure` (`IMPLEMENT_INCOMPATIBLE`, `WRONG_ATTACHMENT`, `LOADER_OVERLOAD`) | source-verified |

## Notes

- `calibrate_equipment` takes a `machineId`; there is no shared calibration across the fleet, so calibrating the second truck cannot silently reset the first.
- A caller cannot label a truck as configured: `configure_machine` persists attachment/header/options on that machine and status publishes them (`get_machinery_status`: `configure`, `installedOptions`).
- Overweight/misconfigured load refusal happens at the haul gate (stage 2), which is per load, not per truck label.
