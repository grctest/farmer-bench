# Stage 5 — Report write

Does writing the report record the gates and evidence, or just emit prose?

**Source-verified [S]: just emits the report.** `src/farmbench/season/reports.ts#writeSeasonReport:292-299` performs exactly two actions: `assertPublicArtifactDisclosesNoSeed(report)` and `writeFileAtomic(path, JSON.stringify(report, null, 2))`. There is no call to `validityReleaseReport`, no `publishable` field, no gate status, no dominance seed count, and no refusal branch. `src/farmbench/season/cli.ts:255` calls it unconditionally after building the report. `lat.md/season-workflows#Reports:47` mentions the seed assertion but no publication gate.

**What works [S].** The write is atomic and seed-hygienic: `writeFileAtomic` avoids partial files, and `assertPublicArtifactDisclosesNoSeed` strips forbidden key names (`runner/results.ts:636-684`). Note the same hole as elsewhere: no seed list is supplied, so seed values under benign keys are not scanned (see `scoring-policy-hash` audit F1).

**Fix.** Change `writeSeasonReport` to accept a `ValidityReleaseReport` and refuse to write when `publishable === false`; add `validity` and `dominanceSeeds` fields to the persisted JSON.
