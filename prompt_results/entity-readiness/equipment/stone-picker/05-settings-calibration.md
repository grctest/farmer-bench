# Stage 5: Settings and calibration: best and worst

**Stage verdict: Fully functional.** Evidence class **source-verified**; no runtime probe. A stone picker correctly has *no* calibration interval or fake overdue setting.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `calibrate_equipment` tool with exact `kind` enum; no stone-picker kind |
| Reachable | PASS | refuse unknown/not-applicable kinds with `VALIDATION_ERROR`/`CALIBRATION_NOT_APPLICABLE` |
| Executed | PASS | `applyCalibrationConsequences` runs every tick for real kinds and posts real state |
| Effective | PASS | spray over-application cash debit, planter stand penalty, till tyre/depth fuel uplift are genuine |
| Observable and recoverable | PASS | status publishes `calibrationDays`; notices name `calibrate_equipment` |
| Settled and durable | PASS | calibration days persisted on machine; consequences once per order/day |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Public tool/schema:** `calibrate_equipment` in `tools/registry/machinery-logistics.ts` (line 112); handler validates `kindRaw` against `CALIBRATION_KINDS` (lines 133–147), refuses `MACHINE_LAID_UP` and `FROZEN_GROUND` with actionable notices (lines 172–195), charges crew hours/cash as priced.
- **Registration/availability:** phase `M/A/E`, machinery domain; schema closed and alias-normalized via registry.
- **Canonical kinds/intervals:** `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` (line 39) = `planter`, `sprayer`, `combine`, `tyres` (no `stone_picker`); `#CALIBRATION_INTERVAL_DAYS` (line 76) = planter 365, sprayer 180, combine 365, tyres 365; `calibrationOverdue` (lines 162/298) reads persisted `calibrationDays`.
- **Handler/engine mutation:** `applyCalibrationConsequences` (`machinery-system.ts` line 1215) runs every tick (called at line 665). For real overdue kinds it posts the sprayer over-application debit (`SPRAYER_UNCALIBRATED`, lines 1257–1311), adds planter population/stand notices (`PLANTER_UNCALIBRATED`, lines 1313–1325), irrigation uniformity loss, and tyre/draft/fuel uplifts through `machineryCalibrationUpliftPct` (`calibration.ts` line 371). No branch matches `stone_pick`.
- **Purchase stamping:** `deliveredCalibrationDays` (`tools/registry/machinery.ts` lines 324–339) maps only `plant→planter`, `spray→sprayer`, `harvest→combine`; `stone_pick` gets no stamp (`kitCalibrationDays` line 315), so no fake due date is created at acquisition.
- **Scheduler/Night caller:** `createMachinerySystem` calls `applyCalibrationConsequences` before odometer/service/lay-up (line 665).
- **Persisted state/invariants:** `machine.calibrationDays` map; `assertStateInvariants` post-invoke/tick.
- **Observation/alert:** `get_machinery_status` publishes `calibrationDays` (registry/machinery.ts line 781); notices name `calibrate_equipment`.
- **Ledger/NAV settlement:** only genuine breaches post cash (sprayer waste); no stone-picker charge.

## Entity-specific checks

- `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` do not invent a fake overdue interval for the picker — **PASS**.
- Screen size, depth and tyre settings are checked where exposed: for stone picking none are exposed, so no setting exists to validate; the calibration tool's strict kind gate refuses a bogus request — **PASS** (scope-appropriate).
- `applyCalibrationConsequences` moves real state for a genuine tolerance breach — **PASS** (sprayer/planter/till paths).
- A bad setting would be disclosed before the field is worked rather than surfacing later as bruised crop — **N/A** for the picker; stone bruise is disclosed up-front by `stoneBruiseRiskPct` in observation (Stage 4), and the settled bruise ceiling is in Stage 10.

## Findings

None stage-specific.

## Resolved since prior audit

No prior stage-5 finding. (`F-EQ-02` odometer fix is a machinery-system item recorded in Stage 9.)

Back to the [pack index](README.md).
