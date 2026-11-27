# Step 4 — Attempt ordering

**Source-verified**:

- `src/farmbench/season/manifests.ts#sealManifestContentHashes` (lines 107-120) copies the manifest array with `[...manifests]` and sorts by `runId` using explicit `<`/`>` code-unit comparison before mapping to `{ runId, hash }`. The original array is not mutated.
- `#createSeasonManifestBundle` (lines 142-144) sorts attempts by `runId` again before storing them and deriving `archiveSeal`.
- For each sealed attempt, `hash = manifest.contentHash ?? attemptContentHash(manifest)` (line 117), so a supplied hash is used when present and recomputed otherwise.

## Sealed-vs-supplied tension

`sealManifestContentHashes` trusts a supplied `manifest.contentHash` when present rather than always recomputing from the manifest body. `verifySealedRunResultRecord` does recompute the provenance fingerprint, and the validity gates recompute archive roots, but there is no counterpart verifier that recomputes every `attemptContentHash` from the stored manifest and compares it to `contentHash` before trusting the seal. A corrupted or stale `contentHash` on a manifest would therefore be sealed as-is.

**Proposed fix (structure-only, changes verification not values)**: add a read-time verifier that, for each attempt in a `SeasonManifestBundle`, recomputes `attemptContentHash(manifest)` and rejects any mismatch before comparing `archiveSeal` to `sealManifestContentHashes(attempts)`. Wire it as a new optional `verifyManifestSeal` hook in `validity/gates.ts#ValidityVerifiers`, keeping the fail-closed convention established by V1/V3. No hash projection changes; no golden update needed if the bundle is currently self-consistent.

## Ordering verdict

Interleaving cannot change the bundle binding: both the seal and the stored attempts are sorted by `runId`. No ordering bug found. `lat.md/code-quality-improvements.md#Determinism and canonical shape`'s description of `sealManifestContentHashes` is accurate.
