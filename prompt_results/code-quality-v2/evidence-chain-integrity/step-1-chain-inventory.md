# Step 1 — Chain inventory

Evidence: **[SRC]**.

1. **Season seed commitment** — `season/manager.ts#commitSeasonSeed:60-74` fingerprints `{{ seasonId, seeds }}`; `assertUnchangedSeasonSeeds` (`:126-140`) forbids reseed/reroll/reorder.
2. **Attempt hash** — `season/manifests.ts#attemptContentHash:98-104` hashes `scoredAttemptCore(manifest)` over `SCORED_ATTEMPT_FIELDS:28-70` (finding 1).
3. **Archive seal** — `season/manifests.ts#sealManifestContentHashes:107-120` sorts attempts by `runId` and hashes `{{ runId, hash }}` pairs (finding 2: `contentHash ?? attemptContentHash`).
4. **Result provenance** — `runner/results.ts#buildResultProvenance:549`, `#resultProvenanceFingerprint:586-590`, `#verifySealedRunResultRecord:604-631` recompute and compare.
5. **Validity gates** — `validity/gates.ts#ValidityVerifiers`, `validity/production-verifiers.ts#productionVerifiersSatisfied` recompute archive roots and fail closed.

No new broken link found beyond findings 1 and 2; the independent verifiers remain recomputing. [SRC]
