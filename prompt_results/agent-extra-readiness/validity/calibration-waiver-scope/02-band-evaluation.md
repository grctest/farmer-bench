# Stage 2 — Band evaluation (re-audit)

Question: from a `--seed 1` run, are all calibration bands actually evaluated
against observed values?

**Runtime not re-probed (operator constraint).** Below is a static trace; the
"observed value" is the observation dictionary the producer builds, not an
executed run result.

## What the docs promise

`lat.md/validity.md` (line 23) names
`src/farmbench/validity/calibration.ts#runCalibrationSweep` as the run-derived
check and `#evaluateCalibrationBand` / `#assertCalibrationBand` as the per-band
checks; line 25 makes `#evaluateCalibrationBands` the finer gate over
`#CALIBRATION_BANDS`.

## Static trace (current source)

1. Producer: `scripts/release.ts#RELEASE_COMMANDS` (release.ts:129–139) runs
   `bun run calibration:report -- --evidence-out dist/calibration-evidence.json`.
2. `scripts/calibration-report.ts#runCalibrationReport` →
   `scripts/calibration-report.ts#buildCalibrationRelease`
   (calibration-report.ts:1260–1359).
3. Validation: `#assertCalibrationBands(CALIBRATION_BANDS)` (line 1270), which
   calls `#assertCalibrationBand` per row and requires at least one band in every
   domain (calibration.ts:1233–1287).
4. Evaluation: `#evaluateCalibrationBands(CALIBRATION_BANDS,
   buildDefaultCalibrationObservations(root))` (calibration-report.ts:1306–1309).
   `#evaluateCalibrationBands` (calibration.ts:1356–1362) maps over every band, so
   each band gets exactly one `CalibrationBandResult` (or `missing-observation`
   when the observation map lacks its id).
5. Observation source: `scripts/calibration-report.ts#buildDefaultCalibrationObservations`
   (calibration-report.ts:454+) reads catalog JSON files, pure engine helpers
   (`weatherYear`, `createSoil`, `dailyNitrogenMineralizationKgHa`, …) and
   `scripts/data/calibration-evidence.json` (`readFileSync` at module load). No
   run is created and no day is advanced.
6. Downstream: `#calibrationAcceptanceGate(acceptanceResults)` (line 1310),
   `#calibrationEvidence(...)` (1311–1314), and the V8 metric-coverage check in
   `src/farmbench/validity/gates.ts#evaluateCalibration` (gates.ts:1015–1022),
   which requires one metric per `#CALIBRATION_BANDS` id and rejects duplicates
   or unknown ids.

## Is the run-derived evaluator live?

`src/farmbench/validity/calibration.ts#runCalibrationSweep` (calibration.ts:160–203)
is the only band evaluator that runs lifecycle drivers over seeds (default 30
days, drivers `noop_loop` and `scripted_farm_year`). A fresh grep over `src/` and
`scripts/` confirms its sole external caller is
`tests/unit/zz-todo-v3-contracts.test.ts` (import line 94, call line 328). It has
**no production caller**. A new file this run,
`src/farmbench/validity/baselines.ts`, calls `runLifecycleDriver` for baseline
validation, but it does not call `runCalibrationSweep` and does not feed
`CALIBRATION_BANDS`.

The driver NAV bands do get run-derived evaluation in the nightly gate:
`src/farmbench/validity/nightly-harness.ts` calls
`src/farmbench/runner/lifecycle-drivers.ts#driverWithinBand` (nightly-harness.ts:326)
on two seeds per driver. But those are `DRIVER_BANDS`, not `CALIBRATION_BANDS`,
and no deviation review can waive them.

Additionally, the doc's description of `runCalibrationSweep` ("checks modeled
revenue against `REVENUE_GUARDRAIL`") does not match its code: the function
compares driver terminal/opening NAV ratios via `driverWithinBand`
(calibration.ts:183–187) and never reads `REVENUE_GUARDRAIL` (which is used only
at calibration.ts:105, 752, 764 by other functions).

## What works

- Every band is evaluated exactly once against a typed observation; unit
  mismatches and null values are explicit dispositions, not silent passes
  (`#evaluateCalibrationBand`, calibration.ts:1290–1353).
- Band and source-register coverage is cross-checked
  (`summarizeCalibrationSourceCoverage`, calibration-report.ts:1301–1305).
- V8 refuses an incomplete or duplicated band set (gates.ts:1015–1022).

## What is broken or missing for an AI agent

- No band is evaluated against a 365-day (or any-day) season run in the live
  path; a season outcome and a calibration verdict are disconnected (F2).
- The only run-derived helper is dead in production, and the doc's description
  of it (`REVENUE_GUARDRAIL`) does not match its code (F2).

## How to fix

Call `#runCalibrationSweep` (or a one-seed, 365-day variant) from
`#buildCalibrationRelease`, merge its metrics by id, and pass the merged list to
both `#calibrationAcceptanceGate` and `#calibrationEvidence`; correct the
`lat.md/validity.md` sentence. If the sweep is intentionally retired, delete it
and fix the doc instead of publishing a dead helper. See **F2** in
`findings-and-fixes.md`.

## Stage verdict

| Check | Result |
| --- | --- |
| Exposed | No (operator script) |
| Reachable | Yes — `release.ts` → `calibration-report` → `evaluateCalibrationBands` |
| Functional | Partially — static observations only; no run-derived evaluation in production |
