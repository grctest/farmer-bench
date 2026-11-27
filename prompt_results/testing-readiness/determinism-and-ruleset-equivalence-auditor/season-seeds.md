# Season seeds

Season seed sets are committed and checked; reseed/reorder is rejected by the shared helper.

- **S** `src/farmbench/season/manager.ts#assertCommonSeasonSeedSet`, `#effectiveSeedFor`, `#planSeasonAttempts` derive replicate seeds deterministically from the common seed set. `lat.md/season-workflows.md#Manifests and sealing` and `lat.md/validity.md#Publication gates` require a common set per season.
- **S** `src/farmbench/validity/gates.ts#evaluateFairness` (`:297–303`) computes `expectedSeedSetHash` and sets `commitmentVerified` only when the expected hash is non-null and equal to the evidence hash; a `TAMPERED-COMMITMENT` value no longer passes merely because a verifier is absent. **STALE:** earlier M2 claim of unconditional trust in the seed commitment.
- **S** residual gate issue: `#evaluateArchives` returns `true` when no verifier is supplied (`gates.ts:388`), so *archive* verification still defaults to trust; finding DA-2 (Medium).
- **R** no season-manifest replay was executed in this pass; the claims are source-verified. The scripted reference seeds 1–3 reproduced their committed hashes, which is consistent with deterministic seed derivation.

Verdict: seed-set commitment fails closed; archive presence verification still needs a verifier to fail closed.
