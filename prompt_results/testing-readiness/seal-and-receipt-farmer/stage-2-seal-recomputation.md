# Stage 2 — Seal recomputation

Requirement: `verifySealedRunResultRecord` and `sealManifestContentHashes` must reject an edited manifest.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `verifySealedRunResultRecord` (`src/farmbench/runner/results.ts:697-738`); `sealManifestContentHashes` (`src/farmbench/season/manifests.ts:108-121`) | source-verified |
| Reachable | Result decoding (`results.ts:445-461`); manifest verification (`manifests.ts:288-316`) | source-verified |
| Executed | Fingerprint is rebuilt and compared (`results.ts:706-713`); per-attempt hashes are recomputed (`manifests.ts:266-277, 306-311`) | source-verified |
| Effective | A mismatched provenance fingerprint or archive seal throws `TypeError` | source-verified |
| Observable | Named errors: "provenance fingerprint does not match", "archive seal mismatch" | source-verified |
| Settled/durable | Verification runs on read/publish, not only write | source-verified |
| Repeatable/economical | Deterministic sort by `runId` before hashing (`manifests.ts:111-120`) | source-verified |

## Trace

`verifySealedRunResultRecord` first validates the sealed schema, then requires `provenanceFingerprint === resultProvenanceFingerprint(provenance)` and that the score record's provider/model belong to the same provenance (`results.ts:700-737`). An edited manifest cannot keep its old seal because `sealManifestContentHashes` hashes the sorted `{runId, hash}` set and `hash` is either the stored `contentHash` or a fresh `attemptContentHash` (`manifests.ts:99-121`). The verifier compares the recomputed seal to the stored `archiveSeal` (`manifests.ts:306-311`).

No finding: this stage is fully functional.
