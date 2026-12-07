# Stage 4 — Seal

Trace `resultProvenanceFingerprint`; does the sealed result carry the scoring identity?

## Trace

- `ResultProvenanceSchema` includes `scoringHash` as a required field (`src/farmbench/runner/results.ts:190-247`).
- `buildResultProvenance` copies the supplied `scoringHash` (`results.ts:563-593`); `attempt.ts:334` supplies `SCORING_POLICY_HASH`.
- `resultProvenanceFingerprint` is `canonicalHash(validateResultProvenance(provenance))` (`results.ts:596-600`), so the scoring hash is inside the fingerprint.
- `createSealedRunResultRecord` recomputes and stores `provenanceFingerprint` (`results.ts:864-907`).
- The portable companion `portableProvenanceFields` also embeds `scoringHash: SCORING_POLICY_HASH` directly (`results.ts:666-671`).

## Assessment

The scoring identity does travel with the sealed record's provenance and with the portable seal. It does not cover the score payload itself (stage 5).

## Gate

Effective for provenance. Evidence class: source-verified.
