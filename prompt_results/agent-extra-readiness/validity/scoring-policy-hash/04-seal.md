# Stage 4 — Seal

Trace `resultProvenanceFingerprint`; does the sealed result carry the scoring identity?

**What works [S/R].** `src/farmbench/runner/results.ts#resultProvenanceFingerprint:586-590` returns `canonicalHash(validateResultProvenance(provenance))` over all 11 mandatory fields (`ResultProvenanceSchema:178-235`, including `scoringHash`, `rulesHash`, `catalogHash`, `engineBuildHash`, `bundleHash`). `createSealedRunResultRecord:741-784` checks provider/model ownership (`:746-753`), writes `schemaVersion: 2` (`:755`), stamps the fingerprint (`:775`) and revalidates with `validateSealedRunResultSchema` (`:777`). Runtime probe: a sealed record built with `scoringHash = SCORING_POLICY_HASH` verified and exposed fingerprint `7e0cde8c6b81dfa5abe50bd207aa22dd42601d640b3752240a3670e7eccf42d6`. `lat.md/provenance-integrity.md#Manifest and result sealing:27-31` describes this chain.

**What is broken [S].** The identity is carried only as an opaque string inside provenance; neither `resultProvenanceFingerprint` nor the seal validates that `scoringHash` is the current policy hash. `src/farmbench/season/attempt.ts:351` writes `SCORING_POLICY_HASH` at settlement time, but a record persisted under an older policy keeps its old hash and still passes `verifySealedRunResultRecord`. There is no version-migration or "stale policy" status exposed to an operator.

**Fix.** Have `createSealedRunResultRecord` accept an expected policy hash and reject a mismatch; surface `scoringPolicyCurrent: boolean` in the publication decision.
