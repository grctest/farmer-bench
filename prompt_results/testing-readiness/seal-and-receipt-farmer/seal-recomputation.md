# Seal recomputation

**Verdict: guarded.** Seals are recomputed from canonical content, not trusted from the artifact.

## Intent

`lat.md/provenance-integrity.md#Manifest and result sealing` requires sealed v2 cards whose fingerprint is recomputed and whose provenance provider/model match the run.

## Reality (source-verified)

- `src/farmbench/runner/results.ts` — `resultProvenanceFingerprint` hashes `validateResultProvenance(provenance)`.
- `:594` — `verifySealedRunResultRecord` validates the sealed schema, recomputes the fingerprint and throws on mismatch, then rebuilds the v1 score record and throws if `scoreRecord.provider/modelKey` differ from `sealed.provenance`; card decode calls the verifier with a guard comment prohibiting removal.
- `src/farmbench/season/manifests.ts:107` — `sealManifestContentHashes(manifests)` sorts by `runId`, maps `hash = manifest.contentHash ?? attemptContentHash(manifest)`, and returns `canonicalHash(...)`; `attemptContentHash` hashes `scoredAttemptCore(manifest)`.

## Observed

Source-verified this pass; no edit-and-reverify runtime probe was executed. The recomputation structure is explicit in the code.

## Classification

**Guarded.** Residual: the verifier trusts the `schemaVersion:2` gate, so a structurally valid but semantically wrong core could pass if the fingerprint is recomputed by the same code — inherent to the design, not a gap found here.
