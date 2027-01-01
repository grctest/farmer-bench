# Verification

Re-verified on 2026-12-29 against the current `src/`, `scripts/` and `lat.md/` tree, with runtime probes.

## Source symbol anchors

| Anchor | File | Symbol | Exported | Live caller(s) |
|---|---|---|---|---|
| `src/farmbench/validity/calibration.ts#CALIBRATION_BANDS` | yes | yes | yes | `scripts/calibration-report.ts:1365`, `gates.ts#evaluateCalibration` |
| `src/farmbench/validity/calibration.ts#evaluateCalibrationBands` | yes | yes | yes | `scripts/calibration-report.ts:1365` |
| `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate` | yes | yes | yes | `scripts/calibration-report.ts:1369` |
| `src/farmbench/validity/calibration.ts#CALIBRATION_DEVIATION_REVIEWS` | yes | yes | yes | `calibration.ts:1423,1668`, `gates.ts:1162`, `catalog-provenance.ts:102`, `scripts/calibration-report.ts:1372,1393,1402,1456` |
| `src/farmbench/validity/calibration.ts#deviationReviewFor` | yes | yes | yes | `calibration.ts:1454,1694`, `gates.ts:1156`, `scripts/calibration-report.ts:1393` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | engine observation path |
| `src/farmbench/validity/gates.ts#evaluateCalibration` (V8) | yes | yes (internal) | no | `evaluateValidityGates` (566) |
| `src/farmbench/validity/gates.ts#waiverAccepted` | yes | yes (internal) | no | `evaluateCalibration` (1172) |
| `src/farmbench/tools/registry.ts#listTools` | yes | yes | yes | tool surface |

## Live-caller chains (verified)

- `scripts/release.ts#RELEASE_COMMANDS` → `calibration:report --report-only --evidence-out dist/calibration-evidence.json` → `buildCalibrationRelease` → `evaluateCalibrationBands` + `calibrationAcceptanceGate` + `calibrationEvidence`.
- `scripts/release.ts#RELEASE_COMMANDS` → `validity:gates --calibration-evidence dist/calibration-evidence.json` → `parseCalibrationEvidence` → `evaluateValidityGates` → `evaluateCalibration` (V8) → `publish-gate#evaluatePublicationGate`.
- `buildObservation` → no calibration/band/waiver state.
- `listTools()` → 526 tools; 0 calibration-band/deviation-review tools.

## Runtime probes (2026-12-29)

| Probe | Command/script | Result |
|---|---|---|
| Calibration report | `bun run scripts/calibration-report.ts` | exit 1; 90 bands (84 pass, 4 documented, 2 missing); `acceptanceStatus: blocked`; accepted `soil-ph-optimum`, `soybean-planting-loss-late`; rejected `waterlogging-onset`, `flowering-heat-onset` |
| Waiver scope function probe | `/tmp/probe-calibration-waiver-scope.ts` | valid accepted; expired/out-of-range/wrong-sourceVersion/missing-range all rejected; forged V8 waiver rejected; expired V8 waiver rejected |
| Review binding probe | `/tmp/check-review-bindings.ts` | all 5 reviews bind to real bands with matching `sourceId` |
| Tool surface scan | `/tmp/list-calib-tools.ts` | 526 tools, 0 calibration-band/review hits |
| Smoke | `bun run farmbench smoke --seed 1` | completed, 4 ticks, `stateHash e4f7b0d0…` |
| 365-day season | `bun run farmbench run --seed 1 --driver noop_loop --years 1 --execution-path dispatcher` | completed 29m26s, 1304 steps, `finalHash 3ccd631d…`, `navCents 4,249,496`; no calibration fields |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/validity.md#Calibration and performance` | yes |
| `lat.md/validity.md#Machine-readable acceptance blockers` | yes |
| `lat.md/validity-evidence.md#Coverage registers and calibration bands` | yes |
| `lat.md/scripts-and-tooling.md` (calibration report section) | yes |

## Summary

- Source anchors checked: 9; missing: 0.
- Runtime probes: 6; contradictory results: 0.
- Scope-enforcement defects found: 0 (the guard works).
- Exposure/operability findings: 1 High, 2 Medium, 3 Low (see `findings-and-fixes.md`).

## Post-implementation verification (2027-01-01)

The 2026-12-29 runtime probes above are the original audit evidence; the commands below were run against the fixed tree.

| Command | Result |
|---|---|
| `bun run scripts/calibration-report.ts --report-only` | exit 0; `status: blocked`, `agreement: both-blocked`, `reviewAsOf: 2027-01-01`, `reviewFileIntegrity.verified: true`; blockers include both missing observations and all 6 unreviewed documented deviations; accepted `soil-ph-optimum`, `soybean-planting-loss-late`; rejected 6 |
| `bun run scripts/calibration-review.ts --list` | exit 0; `integrity.verified: true`, content hash `2a9ca107bab9b00d105278cc560df7a4b02fa655169f47f8b233c6c1d22e61cd`, 5 reviews |
| `bun test tests/unit/validity/calibration-waiver-scope.test.ts` | 6 pass, 0 fail |
| `bun test tests/unit/validity/calibration.test.ts` | 10 pass, 0 fail |
| `bun test tests/unit/validity/validity-gates.test.ts -t "V8"` | 2 pass, 0 fail |
| `bun test tests/unit/validity/recompute.test.ts` | all calibration/waiver tests pass; one unrelated nightly-harness test timed out after 120 s in this environment |
| `bun run /tmp/probe-calib-tool.ts` | `get_calibration_bands` → `OK`; returns bands, reviews, scope rules, blockers |
| `FARMBENCH_DATA_DIR=/tmp/fb-data bun run farmbench run --seed 1 --driver noop_loop --horizon-days 1 --execution-path dispatcher` | exit 0; output keys include `calibration` (total 98, pass 88, documented 8, missing 2, gate blocked, accepted `soil-ph-optimum`/`soybean-planting-loss-late`, 6 rejected) |
| `bunx biome check <touched files>` | 0 errors (formatting applied with `--write`); only pre-existing warnings |
| `bunx lat check` | ran to completion; the 6 calibration-report symbol links broken by the move were restored by re-export wrappers in `scripts/calibration-report.ts` (re-checked by symbol existence). Repo-wide lat check still reports pre-existing errors in unrelated docs/tests. |

Not re-run (environment/time): the full fixed-seed 365-day season (~29 minutes in the original audit) and `bun run golden:update` / reference regeneration (forbidden; hashes are unchanged because the scored result object was not modified).
