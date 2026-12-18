# Stage 4 - Seal

Trace `resultProvenanceFingerprint`: does the sealed result carry the scoring
identity, and does anything verify that identity?

## The chain

1. `src/farmbench/season/attempt.ts#buildAttemptProvenance` (368-425) builds a
   `ResultProvenance` with `scoringHash: SCORING_POLICY_HASH` (382).
2. `src/farmbench/persistence/run-manager.ts#persistManagedRunResult` (295-331)
   creates a v1 card with that provenance, then seals it:
   `createSealedRunResultRecord(record, flags.provenance)` (327) and
   `writeRunResultRecord` (329).
3. `src/farmbench/runner/results.ts#resultProvenanceFingerprint` (607-611) is
   `canonicalHash(validateResultProvenance(provenance))` - the v1 seal, which
   covers provenance only.
4. `#sealedResultFingerprint` (620-643) is the v2 seal:
   `canonicalHash({ domain: 'farmbench-sealed-result-v2', provenance, runId, seasonId, score, usage?, failureClass?, excludedFromRanking? })`.
5. `#createSealedRunResultRecord` (912-959) writes `schemaVersion: 2`,
   `sealVersion: 2` and the v2 fingerprint.
6. On read, `#validateRunResultRecord` (467-531) routes a v2 object through
   `#asRunResultRecordView` (459-464), which calls
   `#verifySealedRunResultRecord` (741-779) before the cast.
7. `#verifySealedRunResultRecord` recomputes the v2 fingerprint (750-754),
   validates the v1 projection's score arithmetic (755-769), and requires
   `record.provider/modelKey === provenance.provider/modelKey` (770-777).

## What works

- The v2 seal genuinely binds the score: `score` is in the fingerprint input,
  so editing a NAV bucket, `profitCents` or `profitable` fails verification
  with `Invalid sealed run result: provenance fingerprint does not match`.
- `seasonId`, `runId`, `usage`, `failureClass` and `excludedFromRanking` are
  also covered.
- `asRunResultRecordView` cannot be bypassed for a v2 shaped object because
  `validateRunResultRecord` dispatches on `schemaVersion === 2`.
- `buildLeaderboard` refuses to mix records with different provenance
  identities (`#resultProvenanceIdentityKey`, 1149-1158).

## What is broken or missing

- **SP-01 (High)**: `verifySealedRunResultRecord` never compares
  `sealed.provenance.scoringHash` to the live `SCORING_POLICY_HASH`. A card
  sealed under a stale or forged identity verifies as long as its own
  fingerprint is consistent. V1's `scoringBound` check compares an
  operator-supplied `committedScoringHash` to the live hash
  (`src/farmbench/validity/gates.ts#evaluateFairness` 777-781 with
  `production-verifiers.ts` 120,147), not to any sealed record or manifest.
- **SP-07 (Medium)**: the v2 fingerprint omits `runNumber`, `baseSeed`,
  `conduct`, `stewardship`, and the top-level `provider`/`modelKey` (the last
  two are cross-checked separately). `runNumber` is replicate identity
  (`src/farmbench/season/manager.ts` 140-148, 519-529).
- **SP-08 (Medium)**: a v1 card with provenance is sealed by
  `resultProvenanceFingerprint`, which does not cover the score, and
  `LeaderboardMedianRunSchema` (346-349) accepts v1 cards. The v1 seal is
  provenance-only by design (`lat.md/provenance-integrity.md` line 31).
- **SP-06 (Medium)**: the human game session builds its own provenance in
  `src/_elysia/app/src/sessions/manager.ts#buildProvenance` (1240-1270) with
  `scoringHash: canonicalHash({ scoring: 'farmbench-realism-v1', engine: ENGINE_VERSION })`
  instead of the live policy hash, then seals it through the same
  `finishManagedRun` path.
- **SP-13 (Low)**: `src/farmbench/runner/run-provenance.ts#portableProvenanceView`
  (50-57) is named in `lat.md/provenance-integrity.md` but has no caller.

## Fixes

1. In `verifySealedRunResultRecord`, after schema validation, add:
   `if (sealed.provenance.scoringHash !== SCORING_POLICY_HASH) throw new TypeError(...)`
   naming the recorded and live values. Import the constant from
   `../engine/scoring.ts`.
2. In `sealedResultFingerprint`, include `runNumber`, `baseSeed`, `conduct`
   and `stewardship`, bump the domain to `farmbench-sealed-result-v3` and
   `sealVersion` to 3.
3. Require `schemaVersion: 2` in `LeaderboardMedianRunSchema`, or extend
   `validateRunResultRecord` to recompute a v1 card's score from its archive
   when provenance is present.
4. Fix `sessions/manager.ts#buildProvenance` to use the exported
   `SCORING_POLICY_HASH` (see SP-06).
5. Wire or remove `portableProvenanceView`.
