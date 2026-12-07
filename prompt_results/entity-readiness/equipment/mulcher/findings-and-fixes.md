# Findings and fixes — Mulcher

No runtime probe was performed; all findings are source-derived.

## MULCHER-M-01 (Medium) — Mulcher calibration consequence is unwired

- **Location:** `mulcherCalibrationLossPct` `src/farmbench/engine/calibration.ts:163`; `applyCalibrationConsequences` `src/farmbench/engine/machinery-system.ts:1166` (no mulcher branch).
- **What the prompt claims:** a genuine configured-tolerance breach moves real state and a bad setting is disclosed up front.
- **What the source does:** `mulcher` is a registered calibration kind (`calibration.ts:54`, 365 d), but nothing calls `mulcherCalibrationLossPct`; no notice or residue loss follows an overdue mulcher.
- **Why it matters:** the agent can pay for a calibration routine that has no effect, and a bad setting is silent.
- **Fix:** in the mulch completion (`crop-operations.ts:1947`) or `applyCalibrationConsequences`, read the bound mulcher's `calibrationDays['mulcher']`, scale `incorporation` by `(1 − mulcherCalibrationLossPct(overdue)/100)`, and emit a `MULCHER_UNCALIBRATED` notice with the enabling tool.
- **Positive regression:** overdue mulcher → lower residue incorporation + one notice; calibrated → full incorporation.
- **Negative regression:** a fresh mulcher is not penalised; a different implement's calibration cannot affect mulch.

## MULCHER-02 (Low) — Calibration kind mapping differs from the prompt

- **Location:** `calibrationKindsForMachine` `src/farmbench/tools/registry/machinery-logistics.ts:67` (`mulcher: ['mulcher']`).
- **What the prompt claims:** the mulcher inherits only the generic tyre calibration debt.
- **What the source does:** it gets `mulcher` and no tyre interval.
- **Fix:** update the prompt/lat docs, or add `'tyres'` to the mulcher mapping if that is intended.

## MULCHER-03 (Low) — Cold-season wear multiplier is 4, not 2

- **Location:** `COLD_WEAR_MULTIPLIER` `src/farmbench/engine/machinery.ts:181`; `machinery-system.ts:448`.
- **Fix:** correct the prompt/docs (the constant is the authority) or change the constant if 2 was intended.

## MULCHER-04 (Low) — Operation tools are not in `machineryToolEntries`

- **Location:** `machineryToolEntries` `src/farmbench/tools/registry/machinery.ts:628`; actual tools `start_work_order` `registry/scheduler.ts:341`, `terminate_crop` `registry/field-work.ts:558`.
- **Fix:** update the prompt's cited surface.

## MULCHER-05 (Medium) — `resaleValueAtCondition` ignores engine hours

- **Location:** `src/farmbench/engine/machinery.ts:488`.
- **What the prompt claims:** resale prices from persisted condition and hours.
- **What the source does:** condition only; `realisticResaleValueCents` (`:565`) and auction (`:1822`) include hours.
- **Fix:** price private sale via `realisticResaleValueCents(machine, condition)`.
- **Positive regression:** high-hours mulcher quotes below a low-hours one at equal condition.
- **Negative regression:** leased machine (resale 0) still quotes 0.
