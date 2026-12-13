# Stage 4 - Seal

Trace `resultProvenanceFingerprint`; does the sealed result carry the scoring identity?

## Trace

- `ResultProvenance` includes `scoringHash` (`src/farmbench/runner/results.ts:542`, schema `:194`).
- `buildResultProvenance` copies the caller's `scoringHash` (`:569`); the season attempt supplies `SCORING_POLICY_HASH` (`src/farmbench/season/attempt.ts:334`).
- `resultProvenanceFingerprint(provenance) = canonicalHash(validateResultProvenance(provenance))` (`results.ts:596-601`) - so the scoring hash is inside the fingerprint.
- `createRunResultRecord` attaches both `provenance` and `provenanceFingerprint` when provenance is supplied (`:406-433`).
- The portable companion seal hardcodes the live `SCORING_POLICY_HASH` in `portableProvenanceFields` (`:669`) rather than reading the record's provenance.

## What works

- The sealed record carries the scoring identity transitively: scoringHash -> provenance -> fingerprint.
- `adapterConfigDigest` also includes `scoringHash` (`:679-694`), so adapter identity changes when the policy changes.
- `detectAdapterDrift` treats a scoring-hash change as a new leaderboard entry (`src/farmbench/validity/bundles.ts:100`).

## What is broken or missing for an agent

1. **Nothing verifies the recorded scoringHash against the live policy.** `verifySealedRunResultRecord` (`:697-737`) only checks `fingerprint === resultProvenanceFingerprint(provenance)`; a record whose provenance carries an old or fabricated `scoringHash` with a recomputed fingerprint verifies.
2. **The fingerprint is not a signature.** Because it is a plain canonical hash of public data, anyone can recompute it after editing provenance; authenticity depends on an outer anchor (archive root/manifest seal).
3. **The portable seal can disagree with the record's provenance** by design: it always uses the live hash (`:669`), so an old record's portable seal changes when the policy changes, while its provenance fingerprint does not.

## How to fix

- In `verifySealedRunResultRecord`, reject `provenance.scoringHash !== SCORING_POLICY_HASH` (or return the mismatch as structured evidence).
- Anchor the fingerprint to the archive root or an operator signature for authenticity.

## Evidence class

Source-verified. Runtime not re-probed.
