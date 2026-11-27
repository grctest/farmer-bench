# Stage 4 — Band report

## Intended contract

`lat.md/validity.md#Calibration and performance:25` states that `evaluateCalibrationBands` compares modeled values with `CALIBRATION_BANDS` tolerances and `calibrationAcceptanceGate` turns band dispositions into a publish decision, with scoped, expiring deviation waivers. `lat.md/validity-evidence.md#Automated evidence assembly:43-47` says evidence is assembled from artifacts.

## What works

- The band path is live and fail-closed for unusable evidence. Probe (`bun scripts/calibration-report.ts --report-only`): 88 bands evaluated, 84 `pass`, 4 `documented` (all covered by scoped accept reviews), 0 missing, 0 incompatible; `acceptanceGate: {ok:true, status:'documented', reason:'4 documented out-of-band deviation(s)', blockers:[]}`.
- `src/farmbench/validity/calibration.ts#evaluateCalibrationBand:1177` distinguishes `missing-observation` and `incompatible-units` from a documented deviation, and `#deviationReviewFor:1441` requires matching band, observed range and unexpired date. Probe contrast: `calibrationAcceptanceGate([])` → ok, but the same bands with no observations → `blocked` with 88 blockers.
- Live caller chain: `scripts/calibration-report.ts#buildCalibrationRelease:1091-1095` calls `evaluateCalibrationBands(CALIBRATION_BANDS, buildDefaultCalibrationObservations(root))` then `calibrationAcceptanceGate(acceptanceResults)`; tests at `tests/unit/validity/calibration.test.ts:60,123,131,164` and `tests/unit/validity/recompute.test.ts:108-114` cover the branches.

## What is broken or missing for an AI agent

- **The band verdict is emitted as the sole V8 publication evidence, so it publishes while the registry path blocks.** Live chain: `scripts/calibration-report.ts#runCalibrationReport:1171-1189` writes only `release.evidence` (from `calibrationEvidence(acceptanceResults, ...)`) to `--evidence-out`; `src/farmbench/validity/evidence.ts#parseCalibrationEvidence:192` parses it; `scripts/validity-gates.ts#runCollection:237-246` loads it; `src/farmbench/validity/gates.ts#evaluateValidityGates:226-228` evaluates V8. Probe: V8 result `{pass:true, evidence:'88 calibration metrics are inside their published bands (4 waived by explicit accept review)'}` while the same season's registry report is `blocked` with 497 blockers.
- `calibrationAcceptanceGate` has no knowledge of the registry claims: no import edge from `validity/calibration.ts` into `engine/calibration-registry.ts`, and `scripts/calibration-report.ts#CombinedCalibrationRelease:1039-1056` has `report` and `acceptanceGate` as sibling fields with **no agreement field**.
- Observations are model outputs (`buildDefaultCalibrationObservations:297-1037` comments: "model outputs, not external verification"), so the band "truth" is self-derived; the source register only supplies provenance confidence.

## How to fix

1. Change `runCalibrationReport`'s `--evidence-out` schema to include both paths: `{v8:{metrics,...}, registry:{status,publishable,blockerCount}, agreement:{ok,status}}`, and extend `parseCalibrationEvidence` to require the new sections.
2. In `src/farmbench/validity/gates.ts#evaluateCalibration`, fail V8 when `agreement.ok !== true`, even if every band metric is inside band or waived.
3. Add an independent observation source (catalog/external artifact) instead of only engine-derived values, as the code comment currently concedes.
