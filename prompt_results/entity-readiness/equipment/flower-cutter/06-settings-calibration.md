# 06 — Settings and calibration

## Verdict for this stage

**Partially functional admissibility.** Calibration does not invent a bogus cutter
interval, but no blade cut-height tolerance exists for the flower cutter.

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| Calibration kind list | `calibration.ts#CALIBRATION_KINDS` | `planter, sprayer, combine, tyres, cultivator_depth, irrigation, tmr_mixer, thermostat, milking_parlor, mower, baler, mulcher` | source-verified |
| Flower cutter calibration | — | `kind:"mower"` maps to the generic `mower` routine; no `flower_cutter` kind is invented | source-verified |
| Intervals | `CALIBRATION_INTERVAL_DAYS` | `mower: 365`; no flower-specific fake interval | source-verified |
| Calibration consequences | `machinery-system.ts#applyCalibrationConsequences` (line 1288) | live Night call at `machinery-system.ts:717`; uses work-order calibration stamps | source-verified |
| Cut-height tolerance | `MOWER_CUTTING_HEIGHT_TARGET_MM` / `MOWER_CUTTING_HEIGHT_TOLERANCE_MM` | exists for forage mower setup (`mowerSettings`) | source-verified |
| Flower cut-height | — | no stem-cut height tolerance or blade setting for `flower_cutter` | source-verified |
| Calibrate tool | `machinery-logistics.ts#calibrateToolEntry` | requires a catalog-applicable `kind`; rejects invalid kind | source-verified |

## Trace

1. `CALIBRATION_KINDS` does not include `flower_cutter`, so no bogus per-machine
   interval is applied to the cutter. Because the catalog kind is `mower`, an
   agent can still run the generic `mower` routine (365-day interval), which is a
   forage cutting-height routine, not a flower stem-cut tolerance.
2. `applyCalibrationConsequences` runs every tick (`machinery-system.ts:717`) and
   changes state for a real calibration breach on sprayer/planter/combine paths;
   the flower cutter has no comparable cut-height setting.
3. `mowerCutQualityLossPct` bounds forage quality loss outside 70 ± 20 mm; there is
   no equivalent for stem length / cut height on `cut_flowers`.

## Finding

- **Low / observation:** there is no genuine cut-height/blade tolerance for the
  cutter. The prompt's "a genuine cut-height/blade tolerance is checked where
  exposed" is only true for the generic `mower` routine, not for flower stem cuts.
  Proposed fix (if the benchmark wants it): add a `flower_cutter` calibration kind
  with a stem-length target and a bounded quality penalty applied at
  `applyCropWorkOrderCompletion`. Positive: a wrong cut-height setting lowers the
  grade band; negative: default settings are neutral.

## Proposed regression scenarios

- **Positive:** a stale/mismatched `mower` calibration does not silently pass a
  flower cut with a full grade.
- **Negative:** an uncalibrated cutter must not be charged a phantom
  `flower_cutter` interval.
