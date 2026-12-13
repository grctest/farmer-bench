# Stage 4: Settings and calibration (best and worst)

Verdict: **Partial**. The 180-day calibration is real, but both a new sprayer and
the starting-fleet sprayer are overdue from day 0 unless calibrated.

Trace: `calibrate_equipment` (`src/farmbench/tools/registry/machinery-logistics.ts:112`)
→ `CALIBRATION_INTERVAL_DAYS.sprayer` (`src/farmbench/engine/calibration.ts:86-99`)
→ `applyCalibrationConsequences` (`src/farmbench/engine/machinery-system.ts:1234-1501`)
→ `SPRAYER_UNCALIBRATED` notice → efficacy stamps →
`applySprayWorkOrderCore` (`src/farmbench/engine/crop-operations.ts:851-980`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| 180-day interval (shorter than planter 365) | `CALIBRATION_INTERVAL_DAYS` `calibration.ts:86-99` | planter 365, sprayer 180 | source-verified |
| 1 h calibration | `CALIBRATION_WORKER_HOURS.sprayer` `calibration.ts:72-84` | 1 | source-verified |
| Overdue over-application 15% | `sprayerOverapplyPct` `calibration.ts:340-342`; `UNCALIBRATED_SPRAY_OVERAPPLY_PCT` `calibration.ts:283` | 0.15 | source-verified |
| Overlap waste | `overlapWastePct` `calibration.ts:359-361`; `LAPSED_OVERLAP_WASTE_PCT` `calibration.ts:286` | 0.075 when RTK is absent, 0 with `guidance_rtk_kit` (`machinery-system.ts:1286-1293`) | source-verified |
| Drift notice | `SPRAYER_UNCALIBRATED` message includes overlap share `machinery-system.ts:1325-1334` | Emitted once per order/day | source-verified |
| Overdue consequence reaches chemical cost and crop | extra chemical consumed at `crop-operations.ts:884-925`; cash waste posted `machinery-system.ts:1294-1324`; phytotoxicity and carryover `crop-operations.ts:940-990` | The applied rate is 1.15× the booked rate; extra litres leave inventory | source-verified |
| Freshly calibrated applies labelled rate | `calibrationOverdue` false → `sprayerOverapplyPct(false)` = 0 | No over-rate | source-verified |
| 1 h cost posts once per interval | calibrate handler accrues worker hours through the labour path; stamp written once | One accrual per call | source-verified |
| New/starting unit starts calibrated | `kitCalibrationDays`/`deliveredCalibrationDays` `src/farmbench/tools/registry/machinery.ts:327-351`; no scenario stamp found | `calibrationDays` absent → `calibrationOverdue` true (`calibration.ts:307-334`) | source-verified |

## Findings

- **NEW-CAL-DEBT** (Medium): a sprayer bought (or received in the starting
  fleet) without a calibration stamp is overdue immediately, so its first spray
  over-applies 15%, consumes extra chemical and can burn the crop. Fix: stamp a
  delivery calibration for sprayer-capable machines, or warn at purchase and
  before the first spray. Positive: first spray after purchase applies the
  labelled rate. Negative: at day 181 without recalibration the 15% over-rate
  returns.
