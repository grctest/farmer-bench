# Path 2 - Seal recomputation

Claim under test: `verifySealedRunResultRecord` and
`sealManifestContentHashes` must reject an edited manifest
(`lat.md/provenance-integrity.md#Manifest and result sealing`).

## Source evidence (source-verified)

- `verifySealedRunResultRecord` (`src/farmbench/runner/results.ts:697`)
  schema-validates the sealed record, recomputes
  `resultProvenanceFingerprint(sealed.provenance)` and throws on mismatch, then
  re-validates the embedded v1 score card and checks that the provenance
  provider/model key belongs to the same run.
- `sealManifestContentHashes` (`src/farmbench/season/manifests.ts`) sorts
  attempts by `runId` and hashes `{runId, hash}` pairs (using the stored
  `contentHash` or recomputing `attemptContentHash`) into one `archiveSeal`.
- `readSeasonManifest` re-derives every attempt content hash, rejects duplicate
  or out-of-order run ids, verifies archive roots by default and recomputes the
  sorted seal; an unsealed bundle is `legacyUnsealed` and fails publication with
  `allowUnsealed: false`.
- The local `attemptContentHash` binds diagnostics and the seed, so an edited
  diagnostic changes the seal (that is also why it is operator-local).

## Observed state changes

None - verification is read-only; an edit is rejected instead of repaired.

## Rejection codes

`TypeError` for a bad fingerprint/schema/provenance-owner mismatch; manifest
read errors for a bad seal.

## Score effect

An edited manifest cannot be ranked or published.

## Verdict

PASS (source-verified).
