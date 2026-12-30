# 05 — Settings and calibration

## Scope

Verify the mulcher has a real calibration kind (not fabricated planter/sprayer/combine
debt), that calibration is applicable only to the mulcher and moves real state only on a
genuine breach, and that any overdue-mulcher consequence is actually consumed at
settlement.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| `CALIBRATION_KINDS` includes `mulcher` | Pass | source-verified | `engine/calibration.ts:39–52` |
| `CALIBRATION_INTERVAL_DAYS.mulcher = 365` | Pass | source-verified | `engine/calibration.ts:76–90` |
| `CALIBRATION_WORKER_HOURS.mulcher = 1` | Pass | source-verified | `engine/calibration.ts:59–73` |
| `calibrationKindsForMachine` maps the mulcher row to `['mulcher']`, no inherited `tyres`/`planter` debt | Pass | source-verified | `tools/registry/machinery-logistics.ts:85–116` (`byKind.mulcher = ['mulcher']`) |
| `calibrate_equipment` refuses an inapplicable kind and stamps real state | Pass | source-verified | `machinery-logistics.ts:142–170` (validates kind + applicability); stamp + `nextDueDay` at `285–320` |
| Calibration cannot be done on a laid-up or freezing day | Pass | source-verified | `machinery-logistics.ts` (state gates, `layUp`/freeze checks) |
| `mulcherCalibrationLossPct` exists | Pass | source-verified | `engine/calibration.ts:149–155` (`MULCHER_MAX_RESIDUE_LOSS_PCT = 5`) |
| `applyCalibrationConsequences` consumes `mulcherCalibrationLossPct` | **Fail** | source-verified | `engine/machinery-system.ts#applyCalibrationConsequences` 1288–1548 has no `order.operation === 'mulch'` branch; the only reference to `mulcherCalibrationLossPct` in `src/` is its declaration (`rg mulcherCalibrationLossPct src/` → 1 file) |
| Bad setting disclosed up front | **Partial** | source-verified | the `calibrate_equipment` description claims the mulcher routine "clears ... residue-incorporation debits", but no settlement step applies that debit; a stale mulcher calibration has no observable consequence |
| `get_machinery_status` projects the calibration stamps | Pass | source-verified | `tools/registry/machinery.ts:650–790` (due/overdue kinds, next due day) |

## End-to-end trace

- **Exposed:** `calibrate_equipment` (order 69, `M/A/E`) publishes `kind` including
  `mulcher` in the enum and accepts a `machineId`.
- **Reachable:** the mulcher row resolves `applicableKinds = ['mulcher']`; an agent can
  calibrate it at purchase or later.
- **Executed:** the handler stamps `calibrationDays.mulcher = dayOrdinal(now)`, charges
  `CALIBRATION_WORKER_HOURS.mulcher = 1` through the labour/wellbeing path and returns
  `nextDueDay`/`nextDueYearIndex`.
- **Effective:** **not wired**. `applyCalibrationConsequences` has no `mulch` branch and its
  early guard skips any non-plan/till/bale order when `machine.calibrationDays` is absent
  (which is the mulcher's state at purchase — `deliveredCalibrationDays` maps only
  plant/spray/harvest). So an overdue mulcher calibration never changes residue
  incorporation, yield, or any notice.
- **Observable:** `get_machinery_status` shows the stamp and the due/overdue projection from
  `calibrationOverdue`, so the status is misleading (it reports overdue with no effect).
- **Settled / durable:** the stamp persists, but no cost/benefit settles.

## Findings

- **MULCHER-M-01 (Medium):** `mulcherCalibrationLossPct` has no live caller. Fix: in
  `applyCalibrationConsequences` add a `mulch` branch keyed on
  `calibrationOverdue('mulcher', machine.calibrationDays?.mulcher, now)` which applies
  `mulcherCalibrationLossPct(true)` to `field.residueKgHa` (and emit a once-per-day
  `MULCHER_UNCALIBRATED` notice). Regression: positive — an overdue mulcher reduces
  incorporation by up to 5% and emits the notice; negative — a freshly calibrated mulcher
  changes nothing and the 365-day interval is respected.
- **MULCHER-L-03 (Low):** the `calibrate_equipment` description advertises the mulcher
  "residue-incorporation debit" that is not yet consumed. Fix lands with MULCHER-M-01.

## Outcome

The calibration kind, interval and stamp are real, but the mulcher consequence is not
consumed at settlement. **Partially functional.**
