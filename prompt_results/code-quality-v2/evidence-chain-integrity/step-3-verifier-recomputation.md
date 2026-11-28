# Step 3 — Verifier recomputation

Evidence: **[SRC]** + prior **[RT]**.

- `validity/gates.ts#ValidityVerifiers` and `validity/production-verifiers.ts#productionVerifiersSatisfied` recompute seed commitments and archive roots and fail closed when a verifier is missing (prior runtime probe: missing verifier fails closed). [SRC]
- `runner/results.ts#verifySealedRunResultRecord:604-631` recomputes `resultProvenanceFingerprint` and rejects a mismatch; it also checks provider/model binding (`:627-631`). [SRC]
- `season/manifests.ts#sealManifestContentHashes:117` (finding 2) is the exception: it accepts `manifest.contentHash` without recomputing, unlike the result and validity paths. [SRC]

**Fix (finding 2)**: add a read-time verifier that recomputes every `attemptContentHash` and rejects mismatches before accepting `archiveSeal`; expose it as an optional hook in `validity/gates.ts#ValidityVerifiers`, following the fail-closed V1/V3 pattern. Verification-only — no hash projection change.
