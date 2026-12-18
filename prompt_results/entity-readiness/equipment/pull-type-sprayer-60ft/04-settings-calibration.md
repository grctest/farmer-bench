# Stage 4: Settings and calibration: best and worst

**Stage verdict: Partially functional.** Evidence class: **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `calibrate_equipment` (order 69, `kind` required), `spray_field` setup/ticket fields, `get_machine_status` calibration state |
| Reachable | PASS | `CALIBRATION_KINDS` admits `sprayer`; `calibrationKindsForMachine` refuses inapplicable kinds; laid-up/frozen are explicit gates |
| Executed | PASS | `applyCalibrationConsequences` runs each tick (line 665); `calibrate_equipment` stamps `calibrationDays[kind]` |
| Effective | PARTIAL | over-application and overlap are real and reach crop efficacy; the published RTK lapse helper is dead and overlap is keyed to a factory-option boolean (SP16-RTK-HELPER) |
| Observable and recoverable | PASS | `SPRAYER_UNCALIBRATED` notice states error % and waste %; `nextDueDay/YearIndex` returned at calibration |
| Settled and durable | PASS | one waste ledger posting per overdue pass; once-keyed notices; efficacy stamps persisted on the order |
| Repeatable and economical | NOT RE-PROBED | no fixed-seed run |

## Trace

- **Public tool / schema:** `calibrate_equipment` (`machinery-logistics.ts#calibrateToolEntry`, lines 109–314) requires `machineId` and `kind` in `CALIBRATION_KINDS`; optional `workerId`. `spray_field` accepts nozzle/pressure/boom/water/tank-mix/ticket fields.
- **Registration / availability:** `calibrate_equipment` is phase `M/A/E`, provider-visible; refused with `MACHINE_LAID_UP` / `FROZEN_GROUND` / `CALIBRATION_NOT_APPLICABLE`.
- **Handler / engine:** `calibration.ts#calibrationOverdue` treats a missing stamp as never calibrated; `CALIBRATION_INTERVAL_DAYS.sprayer = 180` (line 80) versus planter 365. `calibrate_equipment` stamps `calibrationDays.sprayer = dayOrdinal(now)`, consumes `CALIBRATION_WORKER_HOURS.sprayer = 1` through the labour pay path, and returns next due day. No separate cash line is posted; owner hours are unpriced (consistent with `lat.md/crop-operations.md`).
- **Consequences:** `machinery-system.ts#applyCalibrationConsequences` (1215–1478) for an overdue `spray_field`: `sprayerOverapplyPct(true) = 0.15` (`calibration.ts`, lines 329–331), `overlapWastePct(!rtkInstalled) = 0.075` when no RTK kit (lines 347–350, 1262–1266), computes `extraL = hours × areaRateAcH × rateLPerAcre × (error + overlap)`, posts one `crop_protection`/`cash` waste line (1281–1301), emits `SPRAYER_UNCALIBRATED` (1302–1311), and stamps `overapplyPct`/`overlapPct` onto the order's `effectData` (1462–1476).
- **Scheduler/Night:** the pass runs on every tick; `agronomy.ts` consumes the stamp via `agronomy-spray-efficacy.ts#sprayEfficacyForField` (haircut `min(0.5, overapply + overlap)`, line 32) as a live `fieldPestQuality` input (agronomy.ts, line 1645/1751). `crop-operations.ts#applySprayWorkOrderCore` uses the stamp to debit persisted chemical and price crop effect (lines 889–942, 1081).
- **Persistence/invariants:** efficacy stamps are part of `effectData`; notices are once-keyed by year/day/order; invariants validate effect kinds.
- **Observation:** `get_machine_status` and `buildObservation` disclose calibration status/next due; the `SPRAYER_UNCALIBRATED` notice names the enabling tool `calibrate_equipment`.
- **Settlement:** chemical inventory debit + waste cash posting + efficacy haircut all consume persisted truth.

## Entity-specific checks

- 180-day interval confirmed; overdue state is real from the first day (no stamp ⇒ overdue).
- Over-application consumes persisted chemical (`applySprayWorkOrderCore`) and reduces crop protection (`sprayEfficacyForField`), so chemical use, cost and crop effect are worse than the agent's intended rate. A freshly calibrated sprayer gets no stamp and applies the labelled rate.
- **Open residual (SP16-RTK-HELPER):** overlap waste is conditional on the one-time `guidance_rtk_kit` factory option, not on live autosteer/RTK-lapse state; `gpsOverlapReductionPct` has no production caller. The earlier "unconditional overlap" caveat is resolved in its primary behavior; the dead helper/lapse nuance is Low-open.

## Findings

- SP16-RTK-HELPER (Low) — see `findings-and-fixes.md`.

Back to the [pack index](README.md).
