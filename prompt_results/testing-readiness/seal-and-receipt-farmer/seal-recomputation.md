# Seal recomputation

**Verdict: guarded.** Seals are recomputed from canonical content, not trusted from the artifact.

## Intent

`lat.md/provenance-integrity.md#Manifest and result sealing` requires sealed v2 cards whose fingerprint is recomputed and whose provenance provider/model match the run.

## Reality (source-verified)

- `src/farmbench/runner/results.ts:586-590` — `resultProvenanceFingerprint` hashes `validateResultProvenance(provenance)`.
- `:593-634` — `verifySealedRunResultRecord` validates the sealed schema, recomputes the fingerprint and throws on mismatch, then rebuilds the v1 score record and throws if `scoreRecord.provider/modelKey` differ from `sealed.provenance`.
- `:432-456` — the card decode path calls the verifier; the guard comment at `:432` prohibits removal.
- `src/farmbench/season/manifests.ts:107-120` — `sealManifestContentHashes(manifests)` sorts by `runId`, maps `hash = manifest.contentHash ?? attemptContentHash(manifest)`, and returns `canonicalHash(...)`.
- `:103-104` — `attemptContentHash` hashes `scoredAttemptCore(manifest)`.

## Observed

Source-verified only; no edit-and-reverify runtime probe was executed. The recomputation structure is explicit in the code.

## Classification

**Guarded.** Residual: the verifier trusts the `schemaVersion:2` schema gate (`validateSealedRunResultSchema` at `:596`), so a structurally valid but semantically wrong core could pass if the fingerprint is recomputed by the same code; that is inherent to the design, not a gap found here.
