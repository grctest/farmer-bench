# Stage 4 - Settings and calibration: best and worst

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Calibration kinds include `tyres`; interval 365 days | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS` | source-verified |
| Calibration tool resets the per-kind clock and charges worker hours | `src/farmbench/tools/registry/machinery-logistics.ts` (`calibrate_equipment`); `src/farmbench/engine/calibration.ts#CALIBRATION_WORKER_HOURS` | source-verified |
| Machine configure persists attachment/header and installed options | `src/farmbench/tools/registry/machinery-configure.ts` (`configure_machine`); `src/farmbench/engine/machinery.ts#checkMachineConfigure` | source-verified |
| Configure/installed options observable | `src/farmbench/tools/registry/machinery.ts` (`get_machinery_status`: `configure`, `installedOptions`) | source-verified |
| Misconfigured/overloaded binding refused with an actionable code | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (`IMPLEMENT_INCOMPATIBLE`, `WRONG_ATTACHMENT`, `LOADER_OVERLOAD`) | source-verified |

## Notes

- The tyre calibration is a 365-day clock stored in `machine.calibrationDays`; a stale clock is visible in status and is the documented prerequisite for the tyre interval.
- An overweight axle or payload is rejected at the haul gate (stage 2), with `reduce_bushels`/`reschedule` named; there is no separate "overweight configure" path for a truck because trucks carry no attachments in this catalog.
- Worst-case stale calibration does not silently pass a haul gate: payload/axle/GVW gates are independent of calibration.
