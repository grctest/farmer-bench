# Findings and fixes - nightly harness gate

Verdict: **Conditional pass** (lens: the nightly artifact is reviewed and can block a release on regression). Source-only audit; runtime not re-probed.

## Medium

### M-1 The nightly artifact is never compared against a baseline, so regression detection is absolute-only

- Evidence: `buildNightlyArtifact` is called at `scripts/validity-gates.ts:202` and its output is written to `dist/nightly-report.json` by the release step (`scripts/release.ts:171-182`); `dist/release.json` records only `blocked` and `reportHash` (`release.ts:507-514`). `--check` is the only comparison path (`validity-gates.ts:213-249`) and the release never passes it; no committed nightly artifact exists in the repo. `nightlyEvidenceFrom` drops `seedSetHash` (`src/farmbench/validity/nightly-harness.ts:384-410`) and `evaluateNightly` ignores it (`src/farmbench/validity/gates.ts:583-610`).
- Impact: a changed seed set or report that still passes absolute checks is not detected.
- Fix: commit a known-good artifact, pass `--check` from `RELEASE_COMMANDS`, and carry `seedSetHash`/`reportHash` into V11 evidence.

## Low

### L-1 `--nightly` without `--require-minimums` does not block on reduced counts

- Evidence: `requireMinimums` defaults false (`src/farmbench/validity/nightly-harness.ts:76-84`), `belowMinimums` requires it (`nightly-harness.ts:332-334`), and `runNightly` sets it only when the flag is present (`scripts/validity-gates.ts:196-197`). The release step passes it (`scripts/release.ts:177`).
- Fix: default `--nightly` to minimums, or label smoke output distinctly.

### L-2 Baseline gate failure is not reflected in the `publishable` artifact

- Evidence: `publishable = report.publishable && verifiersSatisfied && performanceParity.pass` (`scripts/validity-gates.ts:665-667`) ignores `baselineGate.pass`; the script still exits 1 (`validity-gates.ts:687`) and the release aborts on exit code (`scripts/release.ts:290-299`), but `release.ts:308-312` trusts only the artifact flag.
- Fix: include `baselineGate.pass` in `publishable`.

## Info

### I-1 The suspected dead seam does not reproduce

`runNightlyHarness` has live callers (`scripts/validity-gates.ts:195`, `src/farmbench/validity/evidence.ts:238` via `runReleaseNightlyHarness`), `buildNightlyArtifact` is called (`validity-gates.ts:202`), V11 is emitted with a recomputed nightly in the publish path (`src/farmbench/validity/gates.ts:436-447`, `src/farmbench/validity/production-verifiers.ts:94`), and the release includes the nightly gate (`scripts/release.ts:171-182`).

### I-2 Nightly gate runs with the default master seed

The release step omits `--master-seed` (`scripts/release.ts:171-182`), so it runs with `'nightly'` (`scripts/validity-gates.ts:178`) rather than the prompt's `--master-seed 1`. Deterministic, but not the requested seed.
