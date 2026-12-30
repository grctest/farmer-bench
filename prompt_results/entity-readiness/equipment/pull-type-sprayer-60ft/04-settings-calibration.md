# 04 — Settings and calibration: best and worst

## Verdict

**Partially functional (source-verified).** The 180-day sprayer calibration,
15% over-application, 7.5% overlap waste, `SPRAYER_UNCALIBRATED` notice and the
efficacy haircut all exist and are consumed. But overlap is keyed to
calibration overdue rather than RTK lapse (PTS-60-05), the over-application is
double-charged (PTS-60-04), and calibration has no cash fee and no
once-per-interval guard (PTS-60-08).

## Evidence matrix

| Requirement | Source | Result | Evidence |
|---|---|---|---|
| Sprayer calibration kind | `engine/calibration.ts#CALIBRATION_KINDS` | `'sprayer'` present | source-verified |
| 180-day interval | `#CALIBRATION_INTERVAL_DAYS` | `sprayer: 180` (planter 365) | source-verified |
| No stamp = overdue | `#calibrationOverdue` | `lastCalibratedOrdinal == null` → `true` | source-verified |
| Over-application pct | `#sprayerOverapplyPct` | 15% (`UNCALIBRATED_SPRAY_OVERAPPLY_PCT = 0.15`) | source-verified |
| Overlap waste pct | `#overlapWastePct` | 7.5% (`LAPSED_OVERLAP_WASTE_PCT = 0.075`) | source-verified |
| Overdue consequence posts | `machinery-system.ts#applyCalibrationConsequences` | posts cash waste + `SPRAYER_UNCALIBRATED` notice; stamps `effectData.overapplyPct`/`overlapPct` | source-verified |
| Stamp reaches crop efficacy | `agronomy-spray-efficacy.ts#sprayEfficacyForField` | `1 - min(0.5, overapply+overlap)` haircut; agronomy uses it in `fieldPestQuality` | source-verified |
| Stamp reaches chemical consumption | `crop-operations.ts#applySprayWorkOrderCore` | `appliedRateLPerAcre = rate × (1 + overapplyPct)`; consumes that much inventory | source-verified |
| Freshly calibrated applies label rate | `applySprayWorkOrderCore` fallback | `calibrationOverdue` false → `rateLPerAcre` unchanged | source-verified |
| 1 h calibration cost | `machinery-logistics.ts#calibrateToolEntry`, `CALIBRATION_WORKER_HOURS.sprayer = 1` | 1 worker-hour accrued; owner-hour is unpriced; no cash line; no repeat guard | source-verified (PTS-60-08) |
| Overlap tied to RTK lapse | `#overlapWastePct(rtkLapsed)` shape | runtime call `overlapWastePct(!rtkInstalled)` only inside the overdue branch | source-verified (PTS-60-05) |
| Over-application cost posted once | `applyCalibrationConsequences` + `applySprayWorkOrderCore` | charged as extra inventory AND as cash waste | source-verified (PTS-60-04) |
| Drift notice on overdue | `applyCalibrationConsequences` message | the notice is `SPRAYER_UNCALIBRATED` text only; no separate drift notice | source-verified |

## Trace

`calibrate_equipment { machineId: 'sprayer_pull_60ft', kind: 'sprayer' }` →
validates kind via `CALIBRATION_KINDS`, checks `calibrationKindsForMachine`
(catalog `sprayer` → sprayer), refuses `MACHINE_LAID_UP`/`FROZEN_GROUND`,
charges `CALIBRATION_WORKER_HOURS.sprayer = 1`, stamps
`calibrationDays.sprayer = dayOrdinal` → publishes next due day.

Night: `createMachinerySystem` → for orders that progressed this tick →
`applyCalibrationConsequences` → `overdue('sprayer')` → computes
`errorPct = sprayerOverapplyPct(true)`, `overlap = overlapWastePct(!rtkInstalled)`,
`extraL = hours × areaRateAcH × rate × (error+overlap)`, posts
`crop_protection` debit / `cash` credit `extraL × unitValue`, adds the
`SPRAYER_UNCALIBRATED` notice via `addNoticeOnce`, and stamps
`effectData.overapplyPct`/`overlapPct` on the order.

Completion: `applySprayWorkOrderCore` derives `appliedRateLPerAcre` from the
stamp (or from `calibrationOverdue` when no stamp), consumes inventory, charges
`crop_protection`, computes `subLabelRateOutcome`, `herbicideCarryover`,
`sprayDamage`, and adds the `overapplyPct`-weighted amount. Later agronomy
applies `sprayEfficacyForField`.

## Findings

- **PTS-60-04 (Medium)** — Double charge on the same over-applied litres.
- **PTS-60-05 (Medium)** — Overlap waste keyed to calibration, not RTK lapse.
- **PTS-60-08 (Low)** — 1 h cost is unpriced owner time and recalibration has
  no once-per-interval guard; the overdue path emits `SPRAYER_UNCALIBRATED` but
  no separate drift notice (drift only comes from a neighbour complaint).

## Regression scenarios

- Positive: calibrated on day 200, spray on day 205 → `appliedRateLPerAcre ==
  rate`, no `SPRAYER_UNCALIBRATED`, no waste entry.
- Negative: no calibration stamp, spray on day 200 → `SPRAYER_UNCALIBRATED`
  posted once, chemical consumption 1.15× and crop efficacy reduced by
  `min(0.5, overapply+overlap)`.

