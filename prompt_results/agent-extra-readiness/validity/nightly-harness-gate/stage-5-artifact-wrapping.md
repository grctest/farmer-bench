# Stage 5 - Artifact wrapping

Question: is `buildNightlyArtifact` called anywhere to produce a reviewable content-hashed artifact?

## What works

`buildNightlyArtifact` (`src/farmbench/validity/nightly-harness.ts:422-431`) returns `{schemaVersion: 1, masterSeed, reportHash: canonicalHash(report), report}`. It is called in `runNightly` at `scripts/validity-gates.ts:202`, embedded in the `nightly_gate` output (`validity-gates.ts:266`), and written to `dist/nightly-report.json` when the release step passes `--out` (`scripts/release.ts:171-182`, artifact constant at `release.ts:20`). `dist/release.json` then records `nightly.blocked` and `nightly.reportHash` (`release.ts:507-514`). So the builder is not dead.

## What is broken

"Reviewable" is thin: the artifact is written and its hash is copied into the release record, but nothing reads the artifact back to compare against a prior nightly. `--check` (`scripts/validity-gates.ts:213-249`) is the only consumer of a prior artifact and the release workflow never passes it. There is no committed nightly artifact in the repository to check against (no `*nightly*` artifact outside source/docs).

## Fix

Commit a known-good nightly artifact and pass `--check dist/nightly-baseline.json` from the release step, so a changed report or seed set fails the gate.

Runtime: not re-probed.
