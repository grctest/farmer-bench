# Stage 04 — Settings and calibration

## Stage question

Does an overdue sprayer (180-day interval) cause over-application and overlap waste posted to crop_protection plus a `SPRAYER_UNCALIBRATED` drift notice, does `calibrate_equipment` reset the clock, and does `applyCalibrationConsequences` reach real chemical and crop state rather than a dead string?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | `calibrate_equipment` with `sprayer` kind |
| Reachable | Pass | source-verified | Sprayer machine → `['sprayer','tyres']` |
| Executed | Pass | source-verified | Stamp written; consequence runs at Night |
| Effective | Pass | source-verified | Cash waste posted to `crop_protection`; effectData stamped |
| Observable & recoverable | Pass | source-verified | `SPRAYER_UNCALIBRATED` maps to `calibrate_equipment` |
| Settled & durable | Pass | source-verified | Stamp and order effect persisted |
| Repeatable & economical | Pass | source-verified | 180-day clock re-arms |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Sprayer interval 180 | `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` (`:84-99`) | source-verified | Confirmed |
| Kinds | `calibration.ts#CALIBRATION_KINDS` (`:47-60`) | source-verified | sprayer, tyres |
| Applicable | `src/farmbench/tools/registry/machinery-logistics.ts:92-105` | source-verified | `sprayer: ['sprayer','tyres']` |
| Stamp reset | `machinery-logistics.ts:271-303` | source-verified | Confirmed |
| Overdue predicate | `calibration.ts#calibrationOverdue` (`:304-333`) | source-verified | Missing = never calibrated |
| Over-apply share | `calibration.ts#sprayerOverapplyPct` (`:340-343`) | source-verified | 15% |
| Overlap waste | `calibration.ts#overlapWastePct` (`:359-362`) | source-verified | 7.5% without RTK |
| Consequence | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (`:1166-1263`) | source-verified | Posts `crop_protection` debit / cash credit |
| Notice | `machinery-system.ts:1253-1262` | source-verified | `SPRAYER_UNCALIBRATED` |
| Notice enabling tool | `src/farmbench/engine/observe-alerts.ts:3276` | source-verified | `calibrate_equipment` |
| Night caller | `machinery-system.ts:668` | source-verified | Runs every Night |
| Effect stamp | `machinery-system.ts:1413-1425` | source-verified | `overapplyPct`/`overlapPct` on `spray_field` effect |

## Full trace

- Tool: `calibrate_equipment`.
- Handler: applicability, lay-up/freeze gate, worker hours, stamp.
- Engine: Night `applyCalibrationConsequences` computes extra litres, unit value, posts waste, adds notice, stamps efficacy.
- Scheduler: active/completed spray order with `lastProgressTick`.
- Observation: notice + status `calibrationDays`.
- Ledger / NAV: `crop_protection` expense and cash credit; chemical product value.
- Invariants: stamp/effect persisted.

## Source-verified specifics and gaps

- The waste is real money, not a notice: `extraL = hours × areaRateAcH × rateLPerAcre × (error + overlap)`, priced at the product unit value.
- An RTK kit removes the overlap share (`guidance_rtk_kit` check at `machinery-system.ts:1214-1217`).
- A never-calibrated sprayer is overdue by construction.
- No runtime probe.
