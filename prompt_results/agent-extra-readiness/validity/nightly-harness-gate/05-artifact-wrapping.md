# Artifact wrapping

Stage: is `buildNightlyArtifact` called anywhere to produce a reviewable content-hashed artifact?

## What the code does

- `buildNightlyArtifact(masterSeed, report)` (`src/farmbench/validity/nightly-harness.ts:432-442`) returns `{ schemaVersion: 1, masterSeed, reportHash: canonicalHash(report), report }`.
- Live caller: `scripts/validity-gates.ts#runNightly` calls it at `:207` and puts the result in both the emitted JSON (`artifact`) and the `--out` file.
- Probe (full seed-1 run): `artifact.schemaVersion === 1`, `artifact.reportHash === reportHash === "ff304cc9…"`, and the artifact carries the full blocking report.
- A function-level probe changed one report field (`blocked`) and rebuilt the artifact: `reportHash` changed from `436af6c7…` to `b5caf051…` (`same: false`), so the hash is content-sensitive.
- `--check <artifact.json>` (`scripts/validity-gates.ts:218-253`) reads a prior artifact and requires both `reportHash` and `seedSetHash` to match; a bogus artifact produced `artifactCheck.matched: false` and exit 1.

## Works

- `buildNightlyArtifact` is live (not dead code) and is invoked by the nightly CLI; the emitted JSON and `--out` artifact are content-hashed and reviewable.
- The `--check` comparison path works when an operator supplies a prior artifact.

## Broken or missing

- **No committed baseline artifact exists.** `git ls-files` (with safe.directory) shows no nightly report/baseline; `dist/` is gitignored (`.gitignore:5`). `RELEASE_COMMANDS`' `nightly-gate` step writes `dist/nightly-report.json` but does not pass `--check` (`scripts/release.ts:176-186`).
- `scripts/release.ts#writeReleaseJson` reads `dist/nightly-report.json` only to copy `blocked` and `reportHash` into `dist/release.json` (`:479,521-528`); it never compares them to a previous/committed value. The artifact is write-only across runs.
- Consequence: the artifact is "reviewable" only if a human manually archives and diffs `dist/nightly-report.json` between runs. Nothing in the release gate fails when the seeded drivers/hashes drift while still passing absolute checks and band membership.

## How to fix

- Commit a nightly baseline (e.g., `docs/reference/nightly-baseline.json`, not under gitignored `dist/`), and add `--check docs/reference/nightly-baseline.json` to the `nightly-gate` command in `RELEASE_COMMANDS`.
- Alternatively, have `runReleaseWorkflow` compare the new artifact's `reportHash`/`seedSetHash` against a committed pin and set `blockedBy = 'nightly-gate'` on mismatch.
- Include `seedSetHash`, `driversSampled` and `horizonsSampled` in the `nightly` block written to `dist/release.json`.

## Evidence

- Runtime-probed: full seed-1 artifact `reportHash` / `schemaVersion`; function-level hash-change probe; bogus `--check` probe (exit 1, `matched: false`).
- Source-verified: `src/farmbench/validity/nightly-harness.ts:432-442`; `scripts/validity-gates.ts:207-253`; `scripts/release.ts:17,176-186,479,521-528`; `.gitignore:5`.
