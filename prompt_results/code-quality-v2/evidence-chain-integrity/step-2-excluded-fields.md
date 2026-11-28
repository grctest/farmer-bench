# Step 2 — Excluded fields

Evidence: **[SRC]**.

- `scoredAttemptCore` (`manifests.ts:78-89`) projects only `SCORED_ATTEMPT_FIELDS`; `latencyMs`, `attemptWarnings`, `telemetryErrors`, `observerErrors`, and `contextError` are excluded. The doc comment at `:27` ("wall clock is excluded") is accurate for time but incomplete because an absolute path is environment-dependent. [SRC]
- Still **bound** (finding 1): `archivePath` (`:63`), `archiveDigest` (`:64`), `harnessError`/`harnessErrors` (`:65-66`), `warnings` (`:67`), `operatorTelemetry` (`:68`), `seed` (`:33`), plus `preflight`, `requestCount`, `providerRetries`, `contextTokens`, `contextDegraded`, `modelSettings`. [SRC]
- `season/attempt.ts:723-727` assigns `archivePath = join(opened.directory, 'archive.json')`; `opened.directory` derives from the operator `dataDir`, so the same scored outcomes on a different machine seal differently. [SRC]
- `lat.md/code-quality-improvements.md:21` now states this split explicitly — the prior documentation finding is resolved. [SRC]

**Fix (finding 1)**: remove `archivePath`, `harnessError`, `harnessErrors`, `warnings`, `operatorTelemetry` from the scored core (bind the archive by its canonical `archiveDigest` or a relative path instead). This **changes hashes**: require a `CANONICAL_VERSION`/manifest-schema bump plus reference/golden regeneration in the same authorized change, and keep `lat.md/code-quality-improvements.md:21` in sync with the new list.
