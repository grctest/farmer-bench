# Stage 4 - Regression probe

The prompt asks: lower the sample counts or tamper with a driver - does `blocked` flip and does the script exit nonzero? The legitimate cheap probe is `--check` against a previously saved artifact; the counts probe is `--require-minimums`.

## What the loop expects

A regression probe should be a repeatable pair of runs: save a known-good artifact, re-run, and fail when anything material changed. The probe must not be satisfiable by a smoke run.

## What works

- **Real failures flip `blocked`.** `runNightlyHarness` sets `blocked` when any example, metamorphic or end-to-end check fails, when an exploit sample fails to hold its margin, or when a driver is non-deterministic or out of band (`nightly-harness.ts:335-343`). Tampering with a driver's settlement or RNG would therefore flip `blocked` even without the minimums flag.
- **`--require-minimums` flips below-minimum runs.** `belowMinimums` is true when `requireMinimums` is set and `examples < NIGHTLY_EXAMPLE_COUNT` or `driverSamples < NIGHTLY_DRIVER_SAMPLES` (`nightly-harness.ts:331-334`), and the release command passes it (`scripts/release.ts:171-183`).
- **`--check` compares two fields and exits nonzero on mismatch.** `runNightly` reads a prior artifact, requires a string `reportHash`, resolves `seedSetHash` from the top level or `report.seedSetHash`, and sets `matched` only when both equal the fresh values (`scripts/validity-gates.ts:219-257`). The exit code is `report.blocked || artifactCheck?.matched === false ? 1 : 0` (`:277`). Note that `blocked` itself does not include the check result; the mismatch is visible as `artifactCheck.matched: false` and in the exit code.

## What is broken or missing

- **F-02 (High) - there is no committed artifact to probe against and no caller of `--check`.** `/dist/` is gitignored (`.gitignore:5`), no nightly artifact is committed anywhere in the repo, and `RELEASE_COMMANDS`' nightly step (`scripts/release.ts:171-183`) does not pass `--check`. The only regression comparison in the repo is therefore manual and ephemeral. A regression that still satisfies the absolute checks (for example a 40% NAV drift inside a driver band) is never detected.
- **F-06 (Medium) - lowering counts without the flag exits 0.** `bun run validity:gates -- --nightly --examples 5 --driver-samples 1` produces `blocked: false` and exit 0 when nothing fails. The help text is honest about this (`scripts/validity-gates.ts:80-82`), but the artifact it writes has the same shape and `kind` as a production nightly, so a saved smoke artifact can be mistaken for a baseline.
- **`--check` is brittle to partial artifacts.** If the expected file carries `reportHash` but no `seedSetHash` (top level or nested), `expectedSeedSetHash` is `null` and `matched` is false even when `reportHash` matches (`:237-250`). A hand-written baseline with only the reported hash fails closed - acceptable, but it means the baseline must be the full emitted JSON, whose exact shape matters.

## How to fix

1. Commit a nightly baseline artifact under a tracked path (for example `docs/reference/nightly-baseline.json`) and add `--check docs/reference/nightly-baseline.json` to the `nightly-gate` command in `RELEASE_COMMANDS`.
2. Make `--check` compare the full `NightlyArtifact.report` (or its `reportHash`) plus `seedSetHash`, `driversSampled` and `horizonsSampled`, and report a structured diff of changed groups rather than one boolean.
3. Default `requireMinimums` to true in `runNightly`, keeping an explicit `--allow-below-minimums` for dev runs; mark the emitted artifact `kind: 'nightly_smoke'` when below minimums so it cannot be confused with a gate artifact.
