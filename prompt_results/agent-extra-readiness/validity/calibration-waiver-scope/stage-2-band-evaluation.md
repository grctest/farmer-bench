# Stage 2 — Band evaluation

**Verdict: PASS.** All declared bands are evaluated against observed values on the release path.

**Doc intent.** Prompt: "from a `--seed 1` run, are all calibration bands actually evaluated against observed values?"

**Source-verified.** `buildCalibrationRelease` (`scripts/calibration-report.ts:1065-1169`) asserts band validity (`assertCalibrationBands(CALIBRATION_BANDS)`, `:1075`) and calls `evaluateCalibrationBands(CALIBRATION_BANDS, buildDefaultCalibrationObservations(root))` (`:1097-1100`). `evaluateCalibrationBands` (`calibration.ts:1281-1287`) maps **every** band to `evaluateCalibrationBand(band, observationsById.get(band.id))`, producing a result with `observed`, `withinBand`, `deviationPct`, `disposition` (`:1215-1280`, result type `:274-288`). `summarizeCalibrationBands` counts pass/documented/incompatible/missing per domain (`:1290-1327`). `runCalibrationReport` exposes the report and exits nonzero on failure (`:1172+`).

**Runtime-probed.** `probe.bandEval`: the `corn-gdd-to-maturity` band with observed 1425 → disposition `'documented'` — evaluation reaches the waiver path. No full `--seed 1` report run (bun absent); "all bands" conclusion is source-verified from the unconditional `bands.map`.

**Agent impact.** No defect at evaluation; the failure is in how a documented deviation is waived.

**Fix.** None here.
