# Findings and fixes - scoring policy hash

## High

### H1. The seal covers provenance, not the score

- Where: `src/farmbench/runner/results.ts#resultProvenanceFingerprint`
  (results.ts:595-599) hashes `validateResultProvenance(provenance)` only;
  `verifySealedRunResultRecord` (697-738) recomputes that and checks
  provider/modelKey, never the `score` field.
- Why it matters: a self-consistent score edit (NAV, profit, outcome) survives
  verification; only V3's archive comparison catches it.
- Fix: include a canonical hash of the scored core (`score`, `usage`,
  `runNumber`, `baseSeed`) in the seal, e.g. extend the fingerprint input to
  `{provenance, score}` behind a new schemaVersion, and regenerate goldens per
  the golden-update policy.

### H2. Seed-disclosure guard is vacuous by default

- Where: `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed`
  (results.ts:777-809) defaults `seeds` to `[]`; `writeSeasonReport` calls it
  without seeds (reports.ts:633).
- Why it matters: only the eight `PRIVATE_ARTIFACT_KEYS` names are checked;
  `weatherSeed`, `baseSeed`, `masterSeed` or a seed embedded in a string pass.
- Fix: require a non-empty seed list for public writes and extend
  `PRIVATE_ARTIFACT_KEYS` with every seed-bearing key published by
  `src/farmbench/engine/run-config.ts#publishWeatherSeed` and the season
  manager; call it from `writeSeasonReport` with the committed seeds.

## Medium

### M1. Policy hash is not mechanically tied to basis behaviour

- Where: `SCORING_POLICY_HASH.outcomeBasis` (scoring.ts:1124) is a literal, while
  the basis decision lives in `scoreFarmRun`/`bankruptcyReason`.
- Fix: derive `outcomeBasis` from a single exported rule function used by both
  the hash and `scoreFarmRun`, or add a test that flips the branch and asserts
  the hash changes.

### M2. Haircut edits do not require a version bump

- Where: `SCORING_POLICY_VERSION` (scoring.ts:1109) is independent of
  `FORCED_LIQUIDATION_HAIRCUTS` (1052).
- Fix: pin `{version, hash}` and fail CI when the hash changes under the same
  version.

## Low

### L1. `portableProvenanceHash` covers only eight scored fields

- Where: `PORTABLE_SCORED_FIELDS` (results.ts:608-617) plus normalized usage and
  flags. Conduct/stewardship are included, but `baseSeed` and provenance
  hashes are not.
- Not a defect against the documented domain, but it means the portable digest
  proves less than the local seal; document that explicitly.
