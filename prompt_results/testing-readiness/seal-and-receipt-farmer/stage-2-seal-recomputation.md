# Stage 2 - Seal recomputation

Provenance path: attempt manifest -> `attemptContentHash` ->
`sealManifestContentHashes`; sealed result -> `verifySealedRunResultRecord`.

Design intent: [[lat.md/provenance-integrity.md#Manifest and result sealing]]
- a seal is recomputed from content, never trusted, and an edited manifest is
  rejected.

## Source verification

- `attemptContentHash`
  ([[src/farmbench/season/manifests.ts#attemptContentHash]],
  manifests.ts:99-105) hashes `scoredAttemptCore`, a projection of
  `SCORED_ATTEMPT_FIELDS` (manifests.ts:28-71): identity, outcome, score, NAV,
  usage, conduct, stewardship, provenance-ish fields, `archivePath` and
  `archiveDigest`. Latency and telemetry stay outside.
- `sealManifestContentHashes`
  ([[src/farmbench/season/manifests.ts#sealManifestContentHashes]],
  manifests.ts:108-121) sorts by `runId` and hashes `{runId, hash}` pairs where
  `hash = manifest.contentHash ?? attemptContentHash(manifest)`.
- The reader (`readSeasonManifest`, manifests.ts:247-...) rejects duplicate run
  ids and recomputes `attemptContentHash` against every declared
  `contentHash`, then checks the archive seal.
- `verifySealedRunResultRecord`
  ([[src/farmbench/runner/results.ts#verifySealedRunResultRecord]],
  results.ts:697-738) revalidates the sealed schema, recomputes
  `resultProvenanceFingerprint` (results.ts:596-600), revalidates the score
  card (NAV reconciliation, integer profit, rank exclusion, usage sums), and
  requires the provenance provider/model to match the run.

## State effect (source-derived)

Editing any scored field on a manifest changes its recomputed content hash and
fails the reader; editing a sealed result's provenance fails the fingerprint
check. Neither path rewrites the artifact.

## Note (Low)

The seal helper trusts a supplied `contentHash` (`??`) instead of always
recomputing. The reader and `writeSeasonManifest` (manifests.ts:186-211)
recompute, but a direct caller of `createSeasonManifestBundle` /
`sealManifestContentHashes` could seal a stale hash. See F-39-3.

## Verdict

Effective. Runtime not re-probed.
