# 4. Settings and calibration: best and worst

## Scope

Best: sprayer calibrated every 180 days. Worst: overdue unit causing `sprayerOverapplyPct` over-application and `overlapWastePct` waste posted to `crop_protection` plus a `SPRAYER_UNCALIBRATED` drift notice. Verify `calibrate_equipment` resets the clock, `applyCalibrationConsequences` runs at Night and reaches real chemical/crop state, and the notice is live.

## Evidence matrix

| Trace element | Value (source-verified on 2026-12-29) |
|---|---|
| Calibration kinds | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` includes `sprayer` |
| Interval | `#CALIBRATION_INTERVAL_DAYS.sprayer = 180` |
| Overdue predicate | `#calibrationOverdue('sprayer', lastOrdinal, currentOrdinal)`; missing stamp levels as never-calibrated (overdue from day 1) |
| Over-application | `#sprayerOverapplyPct(true)` = `UNCALIBRATED_SPRAY_OVERAPPLY_PCT` = 0.15 (15%) |
| Overlap waste | `#overlapWastePct(rtkLapsed)` = `LAPSED_OVERLAP_WASTE_PCT` = 0.075 (7.5%) when the `guidance_rtk_kit` option is absent |
| Tool | `calibrate_equipment` (order 69, phase `M/A/E`, `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`) |
| Tool schema/aliases | `machineId`/`machine_id`, `kind` from `CALIBRATION_KINDS`, optional `workerId`/`worker_id`/`operatorId`/`operator`; `inputSchema` (fallback) admits all |
| Tool gates | `CALIBRATION_NOT_APPLICABLE` (catalog kind must match the machine), `MACHINE_LAID_UP`, `FROZEN_GROUND`, `NO_OPERATOR`, `OPERATOR_EXHAUSTED` |
| Handler mutation | Stamps `machine.calibrationDays[kind] = dayOrdinal(yearIndex, day)`; consumes `CALIBRATION_WORKER_HOURS.sprayer` (1 h) via worker `updateWorkerDay` or owner hours |
| Night caller | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`, invoked unconditionally from `createMachinerySystem` on every active/complete spray order that progressed this tick |
| Night mutation | On `overdue('sprayer')`: computes `errorPct = sprayerOverapplyPct(true)`, `overlap = overlapWastePct(!rtkKit)`, `extraL = lastProgressHours × areaRateAcH × rateLPerAc × (errorPct + overlap)`; posts `crop_protection` debit / `cash` credit (`wasteCents = round(extraL × unitValueCents)`) via `applyEffects`; adds `SPRAYER_UNCALIBRATED` notice; stamps `effectData.overapplyPct` / `overlapPct` on the work order |
| Efficacy consequence | `sprayEfficacyForField` (`agronomy-spray-efficacy.ts`) reads the stamped `overapplyPct`/`overlapPct` and applies `min(0.5, max(0, overapplyPct + overlapPct))` efficacy haircut; `applySprayWorkOrderCore` applies the same over-rate to crop damage / carryover / resistance |
| Notice enabling tool | `SPRAYER_UNCALIBRATED` → `calibrate_equipment` (`observe-alerts.ts` `ENABLING_TOOL_BY_NOTICE`) |
| Observation | `get_machinery_status` publishes per-kind `calibration` rows (`lastCalibratedDay`, `dueDay`, `overdueDays`, `overdue`, `overdueKinds`) |
| Invariants | calibration seam validated by `invariants-extra.ts` |

## Gate verdicts

- **Exposed**: yes — one `calibrate_equipment` entry; kinds are closed; aliases admitted.
- **Reachable**: yes — requires a delivered, non-laid-up machine on a non-freezing day and an available hand (or owner). A sprayer with a missing stamp is overdue by construction (an explicit calibrate or the `calibration_kit` factory option is the path).
- **Executed**: yes — handler stamps `calibrationDays`; Night `applyCalibrationConsequences` posts waste and notice.
- **Effective**: yes — `crop_protection` ledger debit, efficacy haircut, crop damage/over-rate, residual stamp.
- **Observable/recoverable**: yes — `SPRAYER_UNCALIBRATED` names `calibrate_equipment`; `get_machinery_status` publishes overdue rows.
- **Settled/durable**: yes — persisted stamp + work-order effect stamp + ledger.
- **Repeatable/economical**: static only; see SP-10 double-pricing caveat.

## Stage verdict

**Fully functional (static)**.

## Findings

- **RTK-OVERLAP / SP-05 (Low)** — `gpsOverlapReductionPct` has no live caller; overlap is a binary kit check.
- **SP-10 (Low)** — over-application chemical may be priced twice (inventory consumption + Night waste posting).

