# 02 — Band evaluation

**Loop stage:** from a `--seed 1` run, are all calibration bands actually evaluated against observed values?

## Live chain (source-verified)

- `src/farmbench/validity/calibration.ts#CALIBRATION_BANDS` (401) is the published list (per-domain bands plus `LATE_CALIBRATION_BANDS` spread at the end); `assertCalibrationBands` (1270 area) validates unique ids/bounds/sources.
- `src/farmbench/validity/calibration.ts#evaluateCalibrationBands` (1361) maps every band through `evaluateCalibrationBand` (1295), returning `pass`, `documented`, `missing-observation` or `incompatible-units` with `deviationPct`.
- **Live caller:** `scripts/calibration-report.ts#buildCalibrationRelease` (line 1365) calls `evaluateCalibrationBands(CALIBRATION_BANDS, buildDefaultCalibrationObservations(root))`.
- That report is a release command: `scripts/release.ts#RELEASE_COMMANDS` runs `bun run calibration:report -- --report-only --evidence-out dist/calibration-evidence.json` (line ~128) before `validity:gates` and `publish`.
- The V8 gate independently re-derives band membership: `src/farmbench/validity/gates.ts#evaluateCalibration` (1172) calls `evaluateCalibrationBand` for every metric and rejects a declared `withinBand`/`disposition` that disagrees.

## What the evaluation actually observes

`scripts/calibration-report.ts#buildDefaultCalibrationObservations` reads the **operator-supplied** `scripts/data/calibration-evidence.json` (loaded once at module load, no URLs, content-hash pinned). It is **not** produced by a season run.

Runtime probe (`bun run scripts/calibration-report.ts`):

- 90 bands evaluated: 84 pass, 4 documented (`soil-ph-optimum`, `waterlogging-onset`, `flowering-heat-onset`, `soybean-planting-loss-late`), 2 missing-observation (`market-analyst-accuracy`, `market-analyst-bias`).
- `acceptanceStatus: blocked`, `agreement: both-blocked`.

## What the 365-day `--seed 1` run produces

Runtime probe (`bun run farmbench run --seed 1 --driver noop_loop --years 1 --execution-path dispatcher`):

- completed in 29m26s, 1304 steps, `finalHash 3ccd631dac95a3d7ab70de36f559d852aeb12a7a1b323965fc6c840bc2130d2d`, `navCents 4,249,496`.
- The result carries no calibration-band observations and no call to `evaluateCalibrationBands`.

## Verdict for this stage

**Bands are evaluated, but only at release from a static operator evidence file — never from a season run.** The prompt's "from a `--seed 1` run, are all calibration bands evaluated" is answered **no**: there is no run→band observation link.

## Evidence

- `source-verified`: `calibration.ts#CALIBRATION_BANDS`, `#evaluateCalibrationBands`, `#evaluateCalibrationBand`; `scripts/calibration-report.ts:1365`; `scripts/release.ts`; `gates.ts#evaluateCalibration`.
- `runtime-probed`: calibration report JSON (`/tmp/calib-report.json`); 365-day CLI season.
- `season-probed`: seed 1, 365 days, no calibration fields.

## Fix

Record the separation in `lat.md/validity.md` (bands are a release gate over operator evidence, not a season output), or add a run-evidence collector that feeds run outcomes into `evaluateCalibrationBands`. See `findings-and-fixes.md#F-03`.
