# 08 — Evidence and settlement

**Loop stage:** does a fixed-seed 365-day year produce observable evidence that both release paths agree, or is one advisory?

## No: a season produces no calibration evidence

The calibration registry and band report are **author/release-time** constructs. They read the
catalog on disk and a static operator evidence file, not simulation state:

- `collectCalibrationClaims` walks `src/farmbench/catalog/data`.
- `collectSourceRegisterClaims` maps `SOURCE_REGISTER`.
- `buildDefaultCalibrationObservations` computes model outputs from catalog data (weather years,
  soil functions, crop profiles) — again not from a season's saved state.

A seed-1 season neither emits claims nor band observations, and no gate compares them.

## Fixed-seed probes run

| Probe | Observed |
|---|---|
| `bun run farmbench smoke --seed 1` | 4 phases, `finalClock` ticks 4, `stateHash e4f7b0d0af969c2fb421411ec6b3aed600c8131664f38a56de6895b335b58e8a`; JSON has no calibration field |
| `bun run farmbench season --provider mock --model mock --seed 1 --runs 1 --days 1 --data-dir /tmp/fb-data --allow-small-sample` | run manifest keys `[schemaVersion, seasonId, generatedAt, attempts, archiveSeal]`; `"calibration"` absent; attempt records contain no calibration fields. (Report build stopped on an unrelated `/score/opening` schema validation error.) |
| `bun run farmbench run --seed 1 --driver noop_loop --years 1 --execution-path direct` | did not complete in a 240 s budget (SIGTERM); the sibling 1-day season probe already shows the season schema carries no calibration fields |

## Which path is advisory today?

- Band acceptance: live, consumed by V8 (`evaluateCalibration`), and fails closed on the two
  missing market-analyst observations plus the unreviewed deviations.
- Registry gate: computed and printed, but not consumed by any release gate; its `registryStatus`
  and `agreement` fields are dropped by `parseCalibrationEvidence`. In the release workflow it is
  weaker than advisory — the calibration step currently throws before writing evidence.

## Verdict

**A fixed-seed year does not produce observable agreement evidence; the registry path is advisory
(and currently unreachable) relative to the band path.** There is no settlement-like loop here to
close: the two paths only meet in `scripts/calibration-report.ts#buildCalibrationRelease`, and that
combined output never feeds `evaluateValidityGates`.

## Evidence

- `source-verified`: `scripts/calibration-report.ts#collectCalibrationClaims` (318), `#buildDefaultCalibrationObservations` (462), `#buildCalibrationRelease` (1319); `src/farmbench/season/reports.ts:506`.
- `season-probed`: smoke `--seed 1`; season `--days 1 --provider mock --seed 1` manifest.
- `runtime-probed`: `/tmp/probe-calibration-registry-gate.ts`.
