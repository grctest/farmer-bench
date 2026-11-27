# Stage 6 — Version binding

Trace how a version change would alter the sealed binding identity without editing a runtime knob.

**Source-verified [S].** `SCORING_POLICY_VERSION` (`src/farmbench/engine/scoring.ts:829`) is an input to `SCORING_POLICY_HASH` (`:839-841`), which is written to `provenance.scoringHash` at `src/farmbench/season/attempt.ts:351`, which is in turn covered by `resultProvenanceFingerprint` (`src/farmbench/runner/results.ts:586-590`) and verified at `:602-609`. So a version bump changes the digest, and a previously sealed record's fingerprint still verifies against its *own* (old) provenance — it does not become invalid. `lat.md/provenance-integrity.md:15` and `lat.md/design-decisions#Hash order:41` state that a policy edit invalidates provenance.

**What is broken [S].** "Invalidates provenance" is not implemented as a release decision: `verifySealedRunResultRecord` never compares `provenance.scoringHash` with the live `SCORING_POLICY_HASH`, and caller grep found `SCORING_POLICY_HASH` only in `scoring.ts` and `attempt.ts:25,351`. No gate, publication command or observation exposes `scoringPolicyCurrent`. An old-policy record can be re-published with a valid seal under a new policy.

**Fix.** Add `assertCurrentScoringPolicy(provenance)` to `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate:26-65` and to `scripts/validity-gates.ts#runCollection`, comparing against the live constant and failing closed with the two hashes in the evidence string.
