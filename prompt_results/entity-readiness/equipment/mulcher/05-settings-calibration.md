# Stage 5: Settings and calibration — best and worst

**Stage verdict: Partially functional.** Evidence class: **source-verified**. Persona seed `mulcher-audit-seed-1`; no dispatcher probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `calibrate_equipment`, `configure_machine` registered with closed schemas |
| Reachable | PASS | catalog-applicable `kind` required; mulcher → `['mulcher']` |
| Executed | PASS | calibration stamps clock and consumes worker-hours via labour path; consequences run at Night |
| Effective | PARTIAL | mulcher consequence helper exists but has no live caller/settlement consumer |
| Observable and recoverable | PASS | overdue notices name enabling tool; bad setting disclosed in description |
| Settled and durable | PASS | calibration clock persisted; labour pay posted |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Kinds/intervals:** `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` includes `planter`, `sprayer`, `combine`, `tyres`, `cultivator_depth`, `irrigation`, `tmr_mixer`, `thermostat`, `milking_parlor`, `mower`, `baler`, `mulcher`. `CALIBRATION_INTERVAL_DAYS`: planter 365, sprayer 180, combine 365, tyres 365, mulcher 365 (lines 76–91). No fake overdue calibration is manufactured for a mulcher by inheriting another kind.
- **Machine mapping:** `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine` maps `mulcher: ['mulcher']` (line 101), so the mulcher has a real 365-day kind.
- **Tool:** `calibrateToolEntry` (machinery-logistics.ts line 117) requires a catalog-applicable kind; "Baler and mulcher routines clear their bounded bale-quality and residue-incorporation debits"; worker-hours accrue as pay (not a cash/repairs line); a laid-up machine or freeze refuses.
- **Consequences at Night:** `machinery-system.ts#applyCalibrationConsequences` (called line 665) handles spray/plant/irrigate/till(cultivator_depth)/mow_forage/bale/tyres with real state writes and notices. There is **no `overdue('mulcher')` branch**.
- **Unwired helper:** `calibration.ts#mulcherCalibrationLossPct` (5%, `MULCHER_MAX_RESIDUE_LOSS_PCT=5`) is defined at lines 149–153 but has **zero callers in `src/`** (grep confirms only its own definition/export). The advertised residue-incorporation debit is therefore not applied to any field/N/outcome.
- **Settings disclosure:** cutting height/residue spread/tyre settings are described in the tool description; `configure_machine` persists them; no hidden later biomass loss (the only harvest-quality consequences are the wired sprayer/planter/baler/mower branches).
- **Evidence class:** source-verified.

## Entity-specific checks

- `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` do not manufacture a fake overdue calibration for a mulcher (its own kind, 365 days).
- `applyCalibrationConsequences` moves real state only for a genuine configured tolerance breach in the wired kinds; the mulcher residue-incorporation debit has no consumer.
- A bad mulcher setting is disclosed up front in the tool description; no unexplained biomass loss occurs later — because the debit is never applied at all (the finding).

## Findings

- **MULCHER-M-01 (Medium, open):** residue-incorporation calibration debit has no settlement consumer. See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
