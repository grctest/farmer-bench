# Stage 5 — Settings, calibration: best and worst

**Stage verdict: Fully functional.** Evidence classes: `source-verified` (calibration tables, consequences on Night ticks), `committed-artifact` (kind constants). No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `calibrate_equipment` / `configure_machine` registered once, provider-visible. |
| Reachable | PASS | `calibrateToolEntry` requires a catalog-applicable `kind`; `configure_machine` admits tool/option fields. |
| Executed | PASS | `applyCalibrationConsequences` runs in `createMachinerySystem.run` on worked ticks. |
| Effective | PARTIAL (by design, not a defect) | No weeder/row-hoe calibration kind exists, so no consequence is manufactured; real breach consequences apply to plant/spray/till/tyres. |
| Observable and recoverable | PASS | Overdue notices name `calibrate_equipment` with the exact `kind`. |
| Settled and durable | PASS | Consequences post once via once-keyed notices/ledger; invariants hold. |
| Repeatable and economical | NOT RE-PROBED | Static only. |

## Complete trace

| Element | Value / source |
|---|---|
| Public tool / action | `calibrate_equipment` (`machinery-logistics.ts#calibrateToolEntry`), `configure_machine` (`machinery-configure.ts#configureMachineToolEntry`). |
| Schema | Exact `kind` union from `CALIBRATION_KINDS`; unknown kind refused before any write. |
| Registration / availability | Both domain `machinery`, phase `M/A/E`, provider-visible; no placeholder. |
| Engine mutation | `calibrationDays[kind]` reset on calibrate; `applyCalibrationConsequences` writes notices and ledger effects for genuine breaches. |
| Scheduler / Night caller | `machinery-system.ts:665` calls `applyCalibrationConsequences(next, clock, seed)` every phase for worked orders. |
| Persisted state / invariants | `machine.calibrationDays`, notices, ledger; invariants post-call. |
| Observation / alert | `SPRAYER_UNCALIBRATED`, `PLANTER_UNCALIBRATED`, `CULTIVATOR_DEPTH` notices with enabling `calibrate_equipment {kind:...}`. |
| Ledger / NAV settlement | Over-application waste debits `crop_protection`/credits `cash` once per notice id. |

## Entity-specific checks (all source-verified)

- **No fake interval for a row hoe:** `CALIBRATION_KINDS` (`calibration.ts:39`) = planter, sprayer, combine, tyres, cultivator_depth, irrigation, tmr_mixer, thermostat, milking_parlor, mower, baler, mulcher — **no `weeder`/`row_hoe`**. `CALIBRATION_INTERVAL_DAYS` = planter 365, sprayer 180, combine 365, tyres 365, cultivator_depth 365. A row hoe is not manufactured a planter/sprayer/combine interval.
- **Spacing against row width:** `ROW_SPACING_MISMATCH` gate in `registry-work-order-activation.ts:860` refuses a hoe when planted `rowSpacingM < 0.3`; `observe-views.ts` publishes `rowSpacingM` before commit.
- **Working depth:** `cultivator_depth` gauge (365-day interval) is checked only for `operation === 'till'` in `machinery-system.ts:996/1356`; a weed pass is not charged a fake depth-gauge consequence.
- **Tyre pressure:** `tyres` kind (365-day interval) with `tyreFuelUpliftPct` feeds draft/burn for the tractor; `applyCalibrationConsequences` checks it where exposed.
- **Genuine tolerance breach changes state:** an overdue sprayer posts waste and an efficacy stamp; an overdue planter stamps population error; an overdue cultivator depth gauge adds draft/fuel notice.

## Resolved since prior audit

- Prior stage-4 claim that "a machine with no matching calibration kind is a coverage gap for implements outside the twelve kinds" is **resolved/no defect**: the prompt explicitly requires that a row hoe not be given a fake planter/sprayer/combine interval, and current source has no weeder kind while still exposing row-spacing, depth (till) and tyre checks.

## Findings

None stage-specific.

Back to the [pack index](README.md).
