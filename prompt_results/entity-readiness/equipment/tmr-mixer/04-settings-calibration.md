# Stage 4 — Settings, ration formulation and calibration

**Stage verdict: Fully functional**

A real mixer-calibration seam exists and a complete-ration composition check is validated and persisted. The prior "no calibration seam" gap is resolved in current source.

## Complete trace

| Element | Current reality | Evidence class / source symbol |
|---|---|---|
| Calibration kind & interval | `CALIBRATION_KINDS` includes `tmr_mixer` (180-day `CALIBRATION_INTERVAL_DAYS`, 1 worker-hour); the published planter/sprayer/combine/tyre intervals remain. | source-verified — `engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#CALIBRATION_WORKER_HOURS`. |
| Calibration action | `calibrate_equipment` accepts `kind: 'tmr_mixer'` via `calibrationKindsForMachine` mapping, gates laid-up/frozen ground, accrues worker hours, stamps `calibrationDays`. | source-verified — `tools/registry/machinery-logistics.ts#calibrateToolEntry` lines 109–248, line 86 mapping. |
| Debit authority | `tmrCalibrationDebitPct(overdue)` = 0.1 when overdue (`TMR_CALIBRATION_OUTPUT_DEBIT_PCT`). | source-verified — `engine/calibration.ts#tmrCalibrationDebitPct`. |
| Persist / consume | `mix_tmr` computes `calibrationOverdue('tmr_mixer', ...)`, stores `tmrMix.calibrationDebitPct` on the ration lot and in result data; feeding the lot stamps `feedLot.rationOutputDebitPct` (`registry-livestock.ts` line 976), which `livestock-husbandry.ts` consumes to cut yield and health and emit a notice. | source-verified — `tools/registry/inputs.ts` lines 951–957, 1102–1106; `tools/livestock/registry-livestock.ts` line 976; `engine/livestock-husbandry.ts` lines 286–297. |
| Composition validation | Four components required (`hay`, `silage`, `cattle-grain`/protein alias, `mineral-mix`); grain must be 40–85% of mix, per-component shares bounded (hay 5–40%, silage 5–45%, grain 40–85%, mineral 1–10%). Missing/short/out-of-bound components are refused non-destructively. | source-verified — `tools/registry/inputs.ts#TMR_*_SPEC`, `TMR_MIX_KG_PER_HOUR`, handler lines 666–760. |
| Persisted composition | `components`, `grainSharePct`, `componentKg`, `tmrMix` stored on the `tmr-ration` lot; observed via `buildObservation.tmrMixing`. | source-verified — `inputs.ts` lines 1093–1122; `engine/observe.ts#buildObservation`. |
| Ration completeness authority | `evaluateRation` cuts yield and health for a missing line; the calibration debit compounds, never replaces, the completeness cut. | source-verified — `engine/livestock-husbandry.ts#evaluateRation` path lines 278–309. |

## Evidence matrix

| Claim | Class | Result |
|---|---|---|
| `tmr_mixer` is a live calibration kind with a published interval | source-verified | Pass |
| Ration-setting error is validated, persisted and consumed (not a caller label) | source-verified | Pass |
| Missing component is refused and persisted composition drives milk/health | source-verified | Pass |

## Stage findings

- None. Note: the published default intervals in the prompt (planter 365 d, sprayer 180 d, combine 365 d, tyres 365 d) remain; the mixer's own 180-day interval and 0.1 debit are additional and live.

## Resolved since prior audit

- **No-calibration-seam** — resolved. `CALIBRATION_KINDS` includes `tmr_mixer`; `tmrCalibrationDebitPct` is priced, persisted on the ration lot and consumed by the ration evaluator. Verified resolved; not re-reported.

Back to [README index](README.md).
