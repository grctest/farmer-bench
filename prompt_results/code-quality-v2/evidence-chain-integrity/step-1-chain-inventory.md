# Step 1 — Chain inventory

Traced hop by hop with the input projection at each link (all source-verified; no file writes).

1. **Season seed commitment** — `src/farmbench/engine/season-seed.ts#commitSeasonSeed(seed, salt)` → hash; `#verifySeasonSeed(seed, commitment, salt)` checks it. Consumed by `validity/production-verifiers.ts#createProductionVerifiers:41-42`.
2. **Attempt execution** — `src/farmbench/season/attempt.ts` builds an `AttemptManifest` (`season/orchestration.ts:39-113`) including identity, outcome, score, `stateHash`, `usage`, `modelSettings`, `archivePath`/`archiveDigest`, harness faults and warnings. `engineBuildHash` is stamped as `ENGINE_VERSION` at `attempt.ts:352` and `cliRunnerIdentity = farmbench ${ENGINE_VERSION}` at line 353.
3. **Attempt content hash** — `src/farmbench/season/manifests.ts#attemptContentHash` → `canonicalHash(scoredAttemptCore(manifest))`, where `scoredAttemptCore` projects `SCORED_ATTEMPT_FIELDS` (lines 28-70).
4. **Bundle seal** — `manifests.ts#sealManifestContentHashes` sorts attempts by `runId` then `canonicalHash` over `{ runId, hash }` pairs (lines 107-120). `createSeasonManifestBundle` attaches `archiveSeal` only when every attempt has a non-empty `contentHash` (lines 145-157); `generatedAt` defaults to wall-clock but is outside the seal.
5. **Archive** — `src/farmbench/persistence/archive.ts#writeRunArchiveManifest` / `#verifyRunArchiveManifest`; roots recomputed from directory contents by `production-verifiers.ts#recomputeArchiveRoots:63-74`.
6. **Result provenance** — `runner/results.ts#buildResultProvenance` (lines 549-583) canonicalizes model settings and pins `rulesHash`, `catalogHash`, `scoringHash`, `engineBuildHash`, `seasonCommitment`, `bundleHash`; `#resultProvenanceFingerprint` hashes the validated provenance; `#createSealedRunResultRecord` (lines 741-781) writes the fingerprint and checks provider/model agreement.
7. **Sealed verification** — `#verifySealedRunResultRecord` (lines 593-634) recomputes `resultProvenanceFingerprint(sealed.provenance)` and rejects mismatch or transplanted provenance.
8. **Validity gates** — `validity/gates.ts#evaluateValidityGates` compares recomputed seed commitments/archive roots (V1/V3); `validity/production-verifiers.ts#productionVerifiersSatisfied` requires non-null recomputed results matching evidence.

## Supplied vs recomputed

`attemptContentHash` and `resultProvenanceFingerprint` recompute from their projections. `sealed.score` itself is schema-validated but not recomputed from simulation state at verification time (step 3 notes this).
