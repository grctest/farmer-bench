# Findings and fixes — evidence-chain integrity

Severity-ranked; all fixes are prose proposals, none applied. **[S]** source-verified, **[R]** runtime-probed.

## F1 — High **[S][R]** `attemptContentHash` binds operator-local paths and diagnostic text

**Locations**: `src/farmbench/season/manifests.ts#SCORED_ATTEMPT_FIELDS` (lines 28-70) includes `archivePath`, `archiveDigest`, `harnessError`, `harnessErrors`, `warnings`, `operatorTelemetry`, `seed`; `season/attempt.ts:723-727` assigns `archivePath = join(opened.directory, 'archive.json')` where `opened.directory` derives from the operator's `dataDir` (`persistence/run-directory.ts#runDirectoryPath:36-50`).

**Runtime probe**: changing only `archivePath`/`archiveDigest` changes the hash (`6b134899…` → `5e439a01…`); `warnings` also changes it, while `latencyMs` does not.

Consequence: `contentHash`/`archiveSeal` are not recomputable on a different machine or `dataDir`, and two runs with identical scored outcomes but different diagnostic detail seal differently. The field-list comment "wall clock is excluded" (line 27) is misleading because an absolute path is operator/environment-dependent.

**Fix**: split evidence-only fields out of the scored core — remove `archivePath`, `harnessError`, `harnessErrors`, `warnings`, `operatorTelemetry` from `SCORED_ATTEMPT_FIELDS`; bind the archive by its canonical `archiveDigest` (or a relative path) instead of the absolute path. **This changes hashes when implemented**: require a `CANONICAL_VERSION`/manifest-schema bump plus reference/golden regeneration in the same authorized change, and update `lat.md/code-quality-improvements.md#Determinism and canonical shape` to list the new exclusions.

## F2 — Medium **[S]** `sealManifestContentHashes` trusts a supplied `contentHash`

**Location**: `src/farmbench/season/manifests.ts#sealManifestContentHashes:117` uses `manifest.contentHash ?? attemptContentHash(manifest)`.

Unlike result provenance (`verifySealedRunResultRecord` recomputes its fingerprint) and validity gates (recompute seed/archive roots), the bundle seal does not verify that a supplied per-attempt hash matches its manifest body.

**Fix**: add a read-time verifier that recomputes every `attemptContentHash` and rejects mismatches before accepting `archiveSeal`; expose it as an optional hook in `validity/gates.ts#ValidityVerifiers` following the fail-closed V1/V3 pattern. Verification-only change; no hash projection change.

## F3 — Low **[S]** Incomplete exclusion list in docs

**Location**: `lat.md/code-quality-improvements.md#Determinism and canonical shape` lists `attemptWarnings`, `telemetryErrors`, `observerErrors`, `contextError` as excluded; `manifests.ts#SCORED_ATTEMPT_FIELDS` also includes `preflight`, `requestCount`, `providerRetries`, `contextTokens`, `contextDegraded`, `modelSettings` beyond the scored outcome.

**Fix**: enumerate the full scored-core vs evidence-only split in the doc after F1 lands; keep the claim tied to the actual `SCORED_ATTEMPT_FIELDS` list with a narrow `[[src/farmbench/season/manifests.ts#SCORED_ATTEMPT_FIELDS]]` link. Documentation-only.

## F4 — Info **[S][R]** What already works

Seed commitment (`season-seed.ts#commitSeasonSeed/#verifySeasonSeed`), archive root recomputation (`production-verifiers.ts#recomputeArchiveRoots`), V1/V3 fail-closed behavior (runtime-probed), result-provenance fingerprint recomputation and provider/model binding (`results.ts#verifySealedRunResultRecord`), and `runId`-sorted sealing (`manifests.ts#sealManifestContentHashes`) are all correct. No fix.

## Validation note

Full `bun run check`/`bun test` were blocked by unrelated parallel-work issues (see `step-5-validation.md`); no file was changed to force a gate green.
