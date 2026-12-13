# Stage 4 - Settings and calibration: best and worst

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| `irrigation` calibration kind, 180-day interval | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS` (`irrigation: 180`) | source-verified |
| Calibration tool resets the clock on the named machine | `src/farmbench/tools/registry/machinery-logistics.ts` (`calibrate_equipment`); `MachineState.calibrationDays` | source-verified |
| Configure records field and application rate | `src/farmbench/tools/registry/machinery-configure.ts` (`installedFieldId`, `applicationRateMmPerHour` bounded 0-100) | source-verified |
| Rate/status observable | `src/farmbench/tools/registry/machinery.ts` (`get_machinery_status`: `installedFieldId`, `applicationRateMmPerHour`) | source-verified |
| Over-application visible in persisted field state | `src/farmbench/engine/crop-zone-commit.ts` (`saturation` clamped 0..1) | source-verified |

## Notes

- Best: rate matched to the ET deficit, calibration inside 180 days. Worst: stale calibration or a rate that saturates the root zone - saturation is clamped in persisted zone soil, so waste is visible rather than silently created.
- A caller-supplied rate is bounded and persisted by configure; the irrigation order's `mm` is capped at 100 per order (`irrigate_field` description and handler).
