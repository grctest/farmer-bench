# Stage 5 — Artifact wrapping

**Intent.** `lat.md/validity.md#Nightly harness`: `buildNightlyArtifact` "emits a reviewable artifact instead of a pass/fail bit."

**Live-caller trace.** `src/farmbench/validity/nightly-harness.ts#buildNightlyArtifact:357` and its return type `NightlyArtifact:349` exist. Grep across `scripts/`, `src/`, and `tests/` finds **no call site**. `scripts/unused-exports-baseline.json:245` lists `src/farmbench/validity/nightly-harness.ts:buildNightlyArtifact` as an accepted unused export — the codebase's own dead-code ratchet confirms it. `scripts/validity-gates.ts#runNightly:131` emits a hand-built object with `kind: 'nightly_gate'` and no `reportHash`.

**--seed 1 probe (real output).** Calling `buildNightlyArtifact('1', await runNightlyHarness({ masterSeed: '1', examples: 8, driverSamples: 1 }))` returns `{ schemaVersion: 1, masterSeed: '1', reportHash: 'dcf912103e7dc62e619b13ebfc9c53934607636997aafd4e7aab14e08abd90a2', report: {...} }`. The helper works; nothing in the release or CLI path invokes it.

**What works.** The content-hash primitive is implemented and deterministic; the report is the correct input.

**What is broken.** There is no reviewable, content-addressed nightly artifact. The only output is stdout JSON, which is "printed and forgotten": it has no hash, no path, and no consumer. An agent cannot compare two nightlies or prove which report a release decision used.

**Fix.** In `scripts/validity-gates.ts#runNightly`, after `const report = await runNightlyHarness(...)`, call `const artifact = buildNightlyArtifact(masterSeed, report)`, write it to a stable path (e.g. `dist/nightly-gate.json` via `Bun.write`, mirroring `scripts/release.ts#writeReleaseJson`), and emit `{ kind: 'nightly_gate', reportHash: artifact.reportHash, artifactPath, ...artifact.report }` to stdout. Remove the corresponding line from `scripts/unused-exports-baseline.json` once a caller exists, and add a test asserting `reportHash` is stable for the same seed.
