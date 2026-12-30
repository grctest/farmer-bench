# 5. Settings and calibration: best and worst

## Scope anchor

A row hoe is not a planter, sprayer or combine: `CALIBRATION_KINDS` /
`CALIBRATION_INTERVAL_DAYS` must not manufacture a fake routine for it, while
spacing against row width, working depth and tyre pressure are checked where
exposed. `applyCalibrationConsequences` must change state for a genuine tolerance
breach and a misaligned or too-deep setting must be disclosed before crop injury
is booked.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Calibration kinds | `engine/calibration.ts#CALIBRATION_KINDS` (line 39), `#CALIBRATION_INTERVAL_DAYS` (line 76) | planter 365, sprayer 180, combine 365, tyres 365, plus cultivator_depth/irrigation/tmr_mixer/thermostat/milking_parlor/mower/baler/mulcher. **No `weeder` or `hoe` kind**; nothing is invented. | source-verified |
| Per-machine calibration projection | `tools/registry/machinery-logistics.ts#calibrationKindsForMachine` (line 75) | Maps catalog `kind` → routines (`tractor: ['tyres']`, `weeder` → `[]`). `get_machinery_status` therefore returns empty `rows` for a row hoe (no fake interval). | source-verified |
| Calibration gate on a hoe | `calibrate_equipment` handler (line 119) | Any `kind` accepted only via `calibrationKindsForMachine`; a no-routine hoe cannot be pseudo-calibrated. `tyres` belongs to the tractor, not the implement. | source-verified |
| Tyre pressure setting | `tools/registry/machinery-configure.ts` (line 572) | `tyrePressureKpa` validated against `MACHINE_PHYSICS_BOUNDS` and stamped on `configure.tyrePressureKpa`; it feeds `soil-grading.ts#compactionUplift` via `machinePhysicsForOrder` (planting compaction path). No hoe-pass fuel effect exists. | source-verified |
| Implement weight / ballast | `configure_machine` (line 520-565) | `implementWeightKg`/`ballastKg` bounds-validated and stamped; weight feeds `machineWeightFuelUpliftPct` and planting compaction. | source-verified |
| Row spacing setting | `configure_machine` (no `rowSpacingM` arg); field zones `rowSpacingM` | **Gap F-03**: row spacing is not a configure input; the only check is `<0.3 m` → `ROW_SPACING_MISMATCH` at activation. The 6.1 m working width is never matched against the planted spacing. | source-verified |
| Working depth setting | `configure_machine` (no depth arg for weed); `weedPassTimingOutcome` | **Gap F-03**: no persisted `workingDepth` field or depth-dependent hoe outcome; only `weedStage`/canopy and operator skill feed `weedPassTimingOutcome`. | source-verified |
| Calibration consequences | `engine/machinery-system.ts#applyCalibrationConsequences` (line 1288) | For sprayer/planter/irrigation/till/mow/skips: posts `SPRAYER_UNCALIBRATED` cash waste, `PLANTER_UNCALIBRATED` stand error, `IRRIGATION_UNCALIBRATED` uniformity drop, `CULTIVATOR_DEPTH_UNCALIBRATED`, etc. Called every tick from `createMachinerySystem` (line 717). No weed/hoe branch (correct — no routine). | source-verified |
| Disclosure before crop injury | `crop-operations.ts` `WEED_PASS_INJURY` / `WEED_TOOL_REJECTED` notices; `observe-views.ts` `hoeInjuryRisk` | Injury notice is emitted on completion; `hoeInjuryRisk` and `rowSpacingM` are disclosed in field observation before commit. | source-verified |

## End-to-end trace

`calibrate_equipment {machineId, kind}` → `calibrationKindsForMachine` (hoe → `[]`)
→ refuses a phantom routine. `configure_machine` validates `tyrePressureKpa`,
`implementWeightKg`, `ballastKg` → stamps `configure` → later `machinePhysicsForOrder`
and fuel draw read those stamps. `applyCalibrationConsequences` runs each tick
for the operations that have routines; a hoe order is unaffected (no branch).

## Verdict

**Partially functional (source-verified)**: calibration is correct (no fake
routine), tyre pressure and weight are exposed; row-width matching and working
depth are absent as hoe settings (F-03).

