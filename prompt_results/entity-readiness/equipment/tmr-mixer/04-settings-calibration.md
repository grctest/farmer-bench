# 04 — Settings, ration formulation and calibration

## Scope

Check the complete four-component dairy TMR (hay, silage, cattle-grain, mineral-mix), share limits, the activity-checked ration seam, and whether the mixer has a live calibration seam (`CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS`, `tmrCalibrationDebitPct`, `applyCalibrationConsequences`).

## Evidence matrix

| Gate | Public surface / symbol | Handler / engine | Persisted | Evidence |
|---|---|---|---|---|
| Four-component composition | `mix_tmr` (`inputs.ts:86-125`) | Requires hay, silage, grain/protein, mineral; share bands hay 5–40%, silage 5–45%, grain 40–85%, mineral 1–10% | Source lots debited; `tmr-ration` lot `components` list + `tmrMix.componentKg` | source-verified |
| Ration completeness | `evaluateRation` (`livestock-ration.ts:199`) | Dairy complete with `tmr-ration` plus persisted components; incomplete gives `outputMultiplier` 0.75/0.5 | `herd.feedLot.components` set by `manage_livestock action=feed` | source-verified |
| Missing line cuts yield + health | `herdDiscipline` (`livestock-husbandry.ts:280-312`) | `yieldMultiplier *= outputMultiplier`; `healthPenalty += (1 - outputMultiplier) × DAIRY_TMR_HEALTH_PENALTY_MAX (3)` | `healthPct` reduced; notice with missing list | source-verified |
| Calibration kinds | `CALIBRATION_KINDS` (`calibration.ts:39`) includes `tmr_mixer` | — | — | source-verified |
| Calibration interval | `CALIBRATION_INTERVAL_DAYS` (`calibration.ts:76`) `tmr_mixer: 180` | `calibrationOverdue` in `mix_tmr` | — | source-verified |
| Calibration tool | `calibrate_equipment` (`machinery-logistics.ts`, order 69) | `calibrationKindsForMachine` maps `tmr_mixer: ['tmr_mixer']`; accepts only if kind applicable; rejects laid-up / frozen day; consumes 1 worker-hour | `machine.calibrationDays.tmr_mixer` | source-verified |
| Debit | `TMR_CALIBRATION_OUTPUT_DEBIT_PCT` 0.1, `tmrCalibrationDebitPct` (`calibration.ts:340-345`) | `mix_tmr` computes overdue + persists `calibrationDebitPct` on `tmrMix` | `tmrMix.calibrationDebitPct`; `Observation.tmrMixing` row | source-verified |
| Debit consumption | `manage_livestock action=feed` (`registry-livestock.ts:981`) → `feedLot.rationOutputDebitPct` → `herdDiscipline` | Yield & gain multiplied by `(1 - debit)`; notice "mixer calibration overdue" | `herd.feedLot.rationOutputDebitPct` | source-verified |
| `applyCalibrationConsequences` | `machinery-system.ts:1288` | Work-order-only pass (sprayer/planter/combine/etc.); not a TMR path | n/a | source-verified |

## Trace

`mix_tmr` → `calibrationOverdue('tmr_mixer', machine.calibrationDays?.['tmr_mixer'], ordinal)` → `tmrCalibrationDebitPct` → stored on the lot. When the lot is fed, the debit is copied onto the herd's `feedLot`, and the Night `herdDiscipline` applies it to milk and gain. `calibrate_equipment {kind: 'tmr_mixer'}` resets the stamp and the debit for later mixes.

### A real calibration seam now exists

The prompt's "no calibration seam" concern is resolved in current source: `tmr_mixer` appears in `CALIBRATION_KINDS`, has a 180-day interval and 1 worker-hour cost, is mapped by `calibrationKindsForMachine`, and the debit is persisted on the lot and consumed at Night.

### Composition edge

`TMR_GRAIN_SPEC.productIds` is `['cattle-grain', 'layer-ration']`, but `TMR_COMPONENTS` (`livestock-ration.ts:92`) requires `cattle-grain`. A mix built from a `layer-ration` lot is accepted by `mix_tmr` yet later evaluates as incomplete (missing `cattle-grain`), a quarter output cut. See TMR-F08.

## Gate verdicts

- **Exposed:** pass — `calibrate_equipment` with `tmr_mixer` kind.
- **Reachable:** pass — requires a `tmr_mixer` machine, thawed day, worker headroom.
- **Executed:** pass — stamp persisted; debit persisted on mix.
- **Effective:** pass — overdue mixer debits 10% of later ration yield.
- **Observable:** pass — `get_machinery_status.calibration` and `Observation.tmrMixing.calibrationDebitPct`.
- **Settled:** pass — calibration worker hours accrue through the labour path / owner-hour seam.
- **Repeatable:** pass — recalibration resets the window; each new mix recomputes.

## Findings

- TMR-F08 (Medium): `layer-ration` accepted as the grain component but not part of `TMR_COMPONENTS`.
- No unenforced "ration-setting label" exists beyond the calibration debit; composition is validated by the handler.

## Status

Evidence class: `source-verified`. Runtime probe: not performed. Outcome: **functional** (with TMR-F08).
