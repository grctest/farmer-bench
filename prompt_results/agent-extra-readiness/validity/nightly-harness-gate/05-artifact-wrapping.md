# Stage 5 - Artifact wrapping

`buildNightlyArtifact(masterSeed, report)` returns `{schemaVersion: 1, masterSeed, reportHash, report}` where `reportHash = canonicalHash(report)` (`src/farmbench/validity/nightly-harness.ts:413-432`).

## What the loop expects

The prompt's question is whether the content-hashed artifact is ever **compared against a committed baseline (`--check`), or only written**.

## What works

- **Wrapping is implemented and deterministic.** `canonicalHash` is the repo's canonical JSON hash (`src/farmbench/core/canonical.ts`), so the same report yields the same `reportHash`, and the artifact includes the master seed and the full report - counts, failure groups, driver samples, seed-set hash - making it genuinely reviewable.
- **It is written and printed.** `runNightly` builds it (`scripts/validity-gates.ts:208`), embeds it in the printed envelope and in `--out` (`:258-275`). The release command writes it to `dist/nightly-report.json` (`scripts/release.ts:171-183`).
- **One live caller.** `buildNightlyArtifact` is imported and called only by `scripts/validity-gates.ts#runNightly` (grep over all `.ts`). Its output type `NightlyArtifact` has no other consumer.

## What is broken or missing

- **F-02 (High) - it is only written.** No code reads `NightlyArtifact.reportHash` for a decision outside the optional `--check` branch, and `--check` itself has no caller in the release workflow. `scripts/release.ts#writeReleaseJson` reads the artifact file but keeps only `blocked` and `reportHash` as inert metadata (`scripts/release.ts:469, 511-518`); `nightlyEvidenceFrom` drops the hash before V11 (`nightly-harness.ts:384-411`). The artifact's hash therefore never changes any decision.
- **F-15 (Low) - the export inventory records it as unconsumed.** `scripts/unused-exports-baseline.json:239-241` lists `buildNightlyArtifact`, `generateHarnessSeeds` and `runRandomizedExamples` as unused exports, which is consistent with the absence of any in-`src` consumer and with the artifact being a write-only side effect of a script.
- **F-12 (Low) - `--out` does not write the artifact shape the help implies.** The help says "`--out` writes the full artifact to a file" (`scripts/validity-gates.ts:82-83`), but the code writes the entire envelope (`{kind, ...scope, blocked, reportHash, exampleFailures, ..., artifact}`), not the `NightlyArtifact`. `--check` compensates by accepting both the top-level and nested `seedSetHash`, but a consumer expecting `schemaVersion`/`masterSeed` at the top level of `dist/nightly-report.json` will not find them.

## How to fix

1. Make the artifact the decision input: persist it at a committed path, compare it in `--check` during release, and feed `reportHash`/`seedSetHash` into `ValidityEvidence['nightly']` so V11 can see it (`gates.ts:644-668`).
2. Write `NightlyArtifact` itself to `--out` (or change the help), and rename the envelope's `reportHash` to avoid two different hashes with the same name.
