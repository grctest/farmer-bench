# Stage 6 - Version binding

Trace how a version change would alter the sealed binding identity without editing a runtime knob.

## Trace

1. `SCORING_POLICY_VERSION` (`src/farmbench/engine/scoring.ts:1141`) is a field of the object hashed into `SCORING_POLICY_HASH` (`:1151-1160`).
2. The season attempt writes that hash into `ResultProvenance.scoringHash` (`src/farmbench/season/attempt.ts:334`).
3. `resultProvenanceFingerprint` hashes the provenance (`src/farmbench/runner/results.ts:596-601`).
4. `adapterConfigDigest` includes `scoringHash` (`:679-694`), so `detectAdapterDrift` (`src/farmbench/validity/bundles.ts:100`) forces a separate leaderboard row.

So a version bump changes the hash, the fingerprint, the adapter digest and the portable seal - no runtime knob needed.

## What works

The version is genuinely part of the identity chain, and the drift detector reacts to it.

## What is broken or missing for an agent

1. **Nothing enforces a version bump.** No test pins `SCORING_POLICY_HASH` or `SCORING_POLICY_VERSION`, and no check compares the version to a changelog or release manifest. A policy edit without a bump changes the hash anyway (for covered fields) but leaves the version stale; an edit to an uncovered field changes neither (stage 3).
2. **No committed expected hash.** Unlike `ARCHITECTURE_TABLE_FINGERPRINT_V1` (pinned in `src/farmbench/core/layer-table.ts`), the scoring hash has no committed value to compare against, so drift is only visible if someone happens to compare provenance.
3. **A version change does not invalidate old records.** `verifySealedRunResultRecord` never checks the version, so an old sealed record remains "verified" under the new policy.

## How to fix

- Commit an expected hash constant and assert it in a test (update deliberately with the version bump).
- Record `SCORING_POLICY_VERSION` in the sealed provenance and reject records from a different major policy at publication.

## Evidence class

Source-verified. Runtime not re-probed.
