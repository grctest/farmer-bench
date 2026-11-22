# Stage 2 — Band evaluation

**Contract (`lat.md/validity.md#Calibration and performance`, line 25):** "Per-domain calibration bands are the finer gate: `evaluateCalibrationBands` compares modeled values with `CALIBRATION_BANDS` tolerances and `calibrationAcceptanceGate` turns band dispositions into a publish decision."

**Live caller chain (traced in source, no fabrication):**

`scripts/calibration-report.ts#runCalibrationReport` (1166) → `buildCalibrationRelease` (1059) → `assertCalibrationBands(CALIBRATION_BANDS)` (1069 → `calibration.ts#assertCalibrationBands` 1144 → `assertCalibrationBand` 1120) → `buildDefaultCalibrationObservations()` (1090) → `evaluateCalibrationBands` (1091 → `calibration.ts` 1243 → `evaluateCalibrationBand` 1177 → `assertCalibrationBand` 1181) → `calibrationAcceptanceGate(acceptanceResults)` (1095) and `calibrationEvidence(...)` (1096).

**`--seed 1` probe (`evidence/calibration-report.txt`, command `bun scripts/calibration-report.ts`):**

- `acceptance`: `total 88, pass 84, documented 4, incompatible 0, missing 0`; all 18 domains represented (weather 6, soil_nutrients 9, phenology 4, stress 3, harvest_drydown 8, timing_curves 5, recommendations 6, options 2, negotiation 2, ecosystem_markets 3, supply_shocks 2, genetics 2, climate 2, management_zones 2, competitors 2, events 4, finance 9, realism 17).
- The four documented bands: `soil-denitrification-onset` (observed 0.6000000000000001, band 0.8–0.9), `corn-gdd-to-maturity` (1425, band 2450–2700), `soybean-gdd-to-maturity` (1200, band 2200–2500), `soybean-planting-loss-late` (0.007, band 0.003–0.005).
- Report `status: "blocked"` with 497 *unrelated* source-register/coverage blockers, while `acceptanceGate.ok: true`.

**What works:** every published band is evaluated with a typed disposition (`pass`/`documented`/`incompatible-units`/`missing-observation`, `calibration.ts:266–271`); unit mismatch and missing observations are distinct blockers (`calibration.ts:1302–1307`); tolerance is applied as a percentage of band width (`calibration.ts:1221–1232`).

**What is broken / missing:**

- The band gate does not automatically run on release. `package.json` `check` does not include `calibration:report`; `scripts/release-check.ts#REQUIRED_SCRIPTS` (18–29) includes `validity:gates` but not `calibration:report`, and `runReleaseCheck` (61–66) only verifies that the scripts *exist* in `package.json`. `scripts/validity-gates.ts:237–246` consumes calibration evidence only if `--calibration-evidence <v8.json>` is passed. A wrong-sourceVersion waiver therefore cannot be caught by `check`.
- The evaluated observations are not from the `--seed 1` season. `buildDefaultCalibrationObservations` (`scripts/calibration-report.ts:297`) draws from catalog files and model helpers with synthetic `calibration-weather-*` seeds; the 365-day dispatcher run (`bun run farmbench run --driver scripted_farm_year --seed 1`) mutates farm state but never feeds `evaluateCalibrationBands`. The persona's "run a season, then evaluate the bands" loop is two disconnected pipelines.

**Fix:** add `calibration:report --report-only` to `check` and to `REQUIRED_SCRIPTS`; make `validity:gates` require a `--calibration-evidence` artifact in CI; have `buildDefaultCalibrationObservations` accept the persisted `--seed 1` run's observations so the accepted bands describe the season actually played.
