# Stage 5 — Settings, calibration: best and worst

**Question:** Does the mulcher avoid a fake overdue interval, and does `applyCalibrationConsequences` move real state for a genuine breach with the bad setting disclosed up front?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial | source-verified |
| Effective | **Partial/Fail** — consequence helper has no caller | source-verified |
| Observable & recoverable | Partial — no mulcher notice | source-verified |
| Settled & durable | Partial | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| `mulcher` is a calibration kind, 365 d | `CALIBRATION_KINDS` `src/farmbench/engine/calibration.ts:54`; `CALIBRATION_INTERVAL_DAYS` `:95` | source-verified | Pass |
| Mulcher maps to `['mulcher']` only | `calibrationKindsForMachine` `src/farmbench/tools/registry/machinery-logistics.ts:67` | source-verified | **Drift vs prompt's "generic tyre"** |
| `mulcherCalibrationLossPct` exists | `src/farmbench/engine/calibration.ts:163` | source-verified | Pass |
| Any production caller of it | none (grep) | source-verified | **Fail (MULCHER-M-01)** |
| `applyCalibrationConsequences` has a mulcher branch | `src/farmbench/engine/machinery-system.ts:1166` — branches for sprayer/planter/irrigation/till/mower/baler only | source-verified | **Fail** |

## Trace

`calibrate_equipment {kind:'mulcher'}` → `calibrateToolEntry` (`machinery-logistics.ts:~110`) stamps `calibrationDays['mulcher']` → no consumer reads it for the mulch operation → no notice, no residue loss.

## Specifics and gaps

- **MULCHER-M-01:** the calibration kind is registered but its consequence is dead; a bad mulcher setting is neither disclosed nor penalised.
- The prompt says the mulcher inherits generic tyre calibration; current mapping gives it only `mulcher` (MULCHER-02).
