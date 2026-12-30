# 5. Settings and calibration: best and worst

## Scope

A specialist harvester is not a planter or sprayer. Verify `CALIBRATION_KINDS` / `CALIBRATION_INTERVAL_DAYS` (planter 365, sprayer 180, combine 365, tyres 365) apply only where the model genuinely exposes them and are not invented for this set. Check whether defoliator height, lifter depth and cleaner setting exist where exposed, whether `applyCalibrationConsequences` moves state for a real tolerance breach, and whether a bad setting is disclosed before sugar/tare losses are booked.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| `CALIBRATION_KINDS` has no beet-lifter row | `engine/calibration.ts#CALIBRATION_KINDS` 35 | source-verified | Pass (not invented) — kinds are planter, sprayer, combine, tyres, cultivator_depth, irrigation, tmr_mixer, thermostat, milking_parlor, mower, baler, mulcher |
| Intervals match the prompt | `engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` 60 | source-verified | Pass — planter 365, sprayer 180, combine 365, tyres 365 |
| No calibration stamp is created for this machine | `buy_machine`/`lease_machine` stamp `calibrationDays` from `CALIBRATION_KINDS` only; the beet lifter's kind `specialist` has no kind row | source-verified | Pass — no fabricated calibration clock |
| `applyCalibrationConsequences` has no lifter branch | `engine/machinery-system.ts#applyCalibrationConsequences` (private, called from `createMachinerySystem`) | source-verified | Pass (neutral) — the function handles combine/planter/sprayer/mower/etc.; a specialist lifter is a no-op |
| Defoliator height / lifter depth / cleaner setting | no state field, no tool argument, no tolerance constant exists for `beet_defoliator_lifter` | source-verified | **Gap (BEET-08)** — the "defoliator" half of the set has no modelled setting or work-order kind; the only lifter effect is the 6% tare/breakage penalty when the bound machine is not a beet lifter (`engine/crop-completion-harvest.ts` 1349) |
| Harvest settings reach the 200 hp set where exposed | `parseHarvestSettingFields` in `src/farmbench/tools/registry-work-order-harvest.ts` (combine/header fields only) | source-verified | Pass (no lifter fields exposed, so no fake setting) |
| A bad setting is disclosed before loss | no setting exists for this set, so nothing is silently booked | source-verified | Pass by omission — but see BEET-08 |
| Manufacturer/tyre calibration reachable for the tractor | `manage_workforce`/`calibrate_machine` for `tyres` on the power unit | source-verified | Pass — a worn/half-calibrated tractor is the only calibration lever for this set |

## End-to-end trace

- **Public tool/action**: `calibrate_machine` (kind-scoped), `get_machinery_status` (shows `calibrationDays` when present), `configure_machine`.
- **Schema**: `calibrate_machine` requires `machineId` and a valid `CALIBRATION_KINDS` value; the beet lifter has no valid kind.
- **Handler / engine mutation**: None for this machine — `calibrationDays` is never stamped; `applyCalibrationConsequences` is a no-op for `kind: 'specialist'`.
- **Scheduler/Night**: `applyCalibrationConsequences` runs in `createMachinerySystem` every tick.
- **Persisted state**: none specific to the lifter.
- **Observation/alert**: none specific to the lifter.
- **Ledger/NAV**: no calibration cost or loss is posted for this set.
- **Invariants**: unaffected.
- **Exact source symbols**: `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS`, `applyCalibrationConsequences`, `lifterBreakagePct` (`crop-completion-harvest.ts` 1349).

## Verdict

**Partially functional (documented non-exposure).** The model correctly invents no calibration routine for a specialist beet lifter, so nothing is silently wrong. It likewise does not model defoliation as a distinct operation, setting or tolerance: the "defoliator" in the name is only reflected by the 6% lifter-breakage penalty applied when the bound harvester is not a beet-scoped lifter (BEET-08). A benchmark farmer gets no way to reason about defoliator height, lifter depth or cleaner setting.
