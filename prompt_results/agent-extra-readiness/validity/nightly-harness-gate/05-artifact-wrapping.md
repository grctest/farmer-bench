# Stage 5 — Artifact wrapping

Is `buildNightlyArtifact` called anywhere to produce a reviewable content-hashed artifact?

**Source-verified [S]: no.** `src/farmbench/validity/nightly-harness.ts#buildNightlyArtifact:357-367` wraps a `BlockingReport` in `{schemaVersion:1, masterSeed, reportHash: canonicalHash(report), report}`. Caller grep across `src/`, `scripts/` and `tests/` found **zero** references to `buildNightlyArtifact` or `NightlyArtifact` beyond its declaration. `scripts/validity-gates.ts#runNightly:156-174` prints a hand-picked subset of the raw report (stage 3) and never hashes it. `lat.md/validity.md:17` describes the artifact as the reviewable wrapper, so the doc names a function with no live caller — a finding in its own right.

**What works [S].** The underlying `BlockingReport` already contains a domain-separated `seedSetHash` (`nightly-harness.ts:344`), so a hashable, deterministic artifact can be built without new data.

**Impact:** no content hash is available for comparing nightly runs across CI or for detecting silent drift in the sampled seed set/horizons; the script's stdout JSON is the only record.

**Fix.** Call `buildNightlyArtifact(masterSeed, report)` in `scripts/validity-gates.ts#runNightly`, print that object, and write it to a committed `nightly/` evidence path; add `--check <artifact>` to compare `reportHash`.
