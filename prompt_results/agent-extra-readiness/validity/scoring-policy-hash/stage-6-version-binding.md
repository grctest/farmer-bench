# Stage 6 — Version binding

Trace how a version change would alter the sealed binding identity without editing a runtime knob.

## Trace

1. `SCORING_POLICY_VERSION` changes (`src/farmbench/engine/scoring.ts:849`).
2. `SCORING_POLICY_HASH` changes because `version` is a hashed field (`scoring.ts:859-869`).
3. Every provenance built with the new hash carries a different `scoringHash` (`runner/results.ts:563-593`, `season/attempt.ts:334`).
4. `resultProvenanceFingerprint` changes (`results.ts:596-600`), and `portableProvenanceHash` changes (`results.ts:674-676`).
5. V1's `committedScoringHash` must equal the recomputed live hash (`src/farmbench/validity/gates.ts:704-721`), so a stale committed hash fails V1.

## Assessment

Version binding is end-to-end through the hash, provenance, fingerprint, portable seal and V1. No runtime knob exists or is needed.

## Gate

Effective and repeatable. Evidence class: source-verified.
