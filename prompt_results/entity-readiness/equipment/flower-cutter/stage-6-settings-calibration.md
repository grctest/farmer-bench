# Stage 6 — Settings and calibration

**Entity:** `flower_cutter` · **Verdict: Partial (FC-04)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| No bogus planter/sprayer/combine interval for cutter | `calibration.ts#CALIBRATION_KINDS:45-58` | source-verified | Effective | PASS |
| Generic `mower` kind at 365 days | `calibration.ts:55` | source-verified | Effective | PASS |
| Cut-quality consequence fires for flower cut | `machinery-system.ts#applyCalibrationConsequences:1118` (`mow_forage` only) | source-verified | Effective | FAIL (FC-04) |
| Bad setting disclosed before acreage cut | `observe.ts#buildObservation` | source-verified | Observable | PARTIAL (FC-04) |

**Full trace:** calibration kind → due check → consequence → grade. **Gates:** Effective/Observable PARTIAL. **Findings:** FC-04 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
