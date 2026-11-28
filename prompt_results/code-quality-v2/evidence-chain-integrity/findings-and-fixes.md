# Findings and fixes — evidence-chain integrity (current source)

Severity-ranked; all fixes are prose proposals, none applied. **[SRC]** source-verified, **[RT]** runtime-probed, **[ART]** committed-artifact.

## Previously reported — now resolved
### RESOLVED (was F3, Low): incomplete exclusion list in docs
`lat.md/code-quality-improvements.md:21` now lists the evidence-only exclusions (`latencyMs`, `attemptWarnings`, `telemetryErrors`, `observerErrors`, `contextError`) **and** the still-bound evidence fields (`archivePath`, `archiveDigest`, `harnessError`, `harnessErrors`, `warnings`, `operatorTelemetry`, `seed`), with an explicit note that exclusion requires a canonical-version bump and golden regeneration. [SRC]. No fix remains.

## Current findings

### F1 — High **[SRC]** `attemptContentHash` binds operator-local paths and diagnostic text
**Locations**: `src/farmbench/season/manifests.ts#SCORED_ATTEMPT_FIELDS:28-70` (includes `archivePath`, `archiveDigest`, `harnessError`, `harnessErrors`, `warnings`, `operatorTelemetry`, `seed`); `season/attempt.ts:723-727` derives `archivePath` from the operator `dataDir` via `persistence/run-directory.ts#runDirectoryPath`.
The same scored outcomes with different diagnostics or a different `dataDir` seal differently, so `contentHash`/`archiveSeal` are not yet recomputable on another machine. The `:27` comment "wall clock is excluded" does not cover environment-dependent paths.
**Fix**: split evidence-only fields out of the scored core — remove `archivePath`, `harnessError`, `harnessErrors`, `warnings`, `operatorTelemetry`; bind the archive by canonical `archiveDigest` (or a relative path). **Hash-changing**: require `CANONICAL_VERSION`/manifest-schema bump plus reference/golden regeneration in the same authorized change; update `lat.md/code-quality-improvements.md:21`.

### F2 — Medium **[SRC]** bundle seal trusts a supplied `contentHash`
**Location**: `src/farmbench/season/manifests.ts#sealManifestContentHashes:117` — `hash: manifest.contentHash ?? attemptContentHash(manifest)`.
Unlike result provenance and validity gates, the read-time bundle seal does not verify that a supplied per-attempt hash matches its manifest body.
**Fix**: add a verifier that recomputes every `attemptContentHash` and rejects mismatches before accepting `archiveSeal`; expose it as an optional hook in `validity/gates.ts#ValidityVerifiers` following the fail-closed V1/V3 pattern. Verification-only; no hash projection change.

### F3 — Info **[SRC]** What already works
Seed commitment (`manager.ts#commitSeasonSeed/#assertUnchangedSeasonSeeds`), archive-root recomputation (`production-verifiers.ts#productionVerifiersSatisfied`), V1/V3 fail-closed behavior, result-provenance fingerprint recomputation/provider-model binding (`results.ts#verifySealedRunResultRecord`), and `runId`-sorted sealing all hold. No fix.

### F4 — Info **[RT][ART]** Equivalence gate currently blocked
`scoring-validity` 13/13 and `lat check` pass; `reference:check` fails on seed-2 profit drift and golden `noop-run.json` catalogHash drift (`e0adb84b…` committed vs `408500d4…` current). Do not regenerate artifacts as a shortcut.

## Verification posture
Proposed F2 is verification-only and hash-preserving; F1 is deliberately hash-changing and must be bundled with a version bump and regenerated artifacts. No repository file was edited.
