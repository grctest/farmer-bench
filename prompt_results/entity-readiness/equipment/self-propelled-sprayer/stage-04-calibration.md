# Stage 4 - Settings and calibration

Verdict: **Partially functional** (SP-05, RTK overlap).

## Claim under test

A calibrated sprayer has a current 180-day stamp; an overdue unit must cause
`sprayerOverapplyPct` over-application and `overlapWastePct` waste posted to `crop_protection` plus
a `SPRAYER_UNCALIBRATED` drift notice; `calibrate_equipment` resets the clock;
`applyCalibrationConsequences` runs at Night and reaches real chemical/crop state; the notice is
not a dead string.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Sprayer interval 180 days | `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` (84-100), `sprayer: 180` | source-verified |
| Sprayer is a sprayer routine | `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine` (60-105), `sprayer: ['sprayer','tyres']` | source-verified |
| Clock resets | `calibrate_equipment` (115-300); `calibrationOverdue` (`calibration.ts` 173-190) | source-verified |
| Over-application pct | `calibration.ts#sprayerOverapplyPct` (340-343) | source-verified |
| Overlap waste pct | `#overlapWastePct` (359-362) | source-verified |
| Night consequence posts crop_protection waste | `machinery-system.ts#applyCalibrationConsequences` (1281-1330): `crop_protection` debit / `cash` credit | source-verified |
| `SPRAYER_UNCALIBRATED` notice has a caller | same 1332-1340 | source-verified |
| Efficacy stamp persisted on the order | 1493-1512 (`effectData` stamp with overapply/overlap) | source-verified |
| RTK installed option read | 1286-1289 (`guidance_rtk_kit`) | source-verified |

## Finding SP-05 (Medium, retained RTK-OVERLAP)

`overlapWastePct(!rtkInstalled)` returns 0 whenever the `guidance_rtk_kit` option is installed,
even when the sprayer is overdue, and the overlap term only exists in the overdue branch. There is
no overlap waste derived from actual pass geometry; a sprayer without RTK but with a current
calibration gets no overlap debit. Fix: derive overlap from the persisted guidance configuration
and pass geometry (or document that RTK fully eliminates it).

Positive regression: an overdue sprayer without RTK posts over-application + overlap waste.
Negative regression: a calibrated sprayer with RTK posts none.

## Notes

The uncalibrated drift notice is live and paired with a real cash posting, not a notice-only
string; the earlier notice-only claim is resolved in current source.
