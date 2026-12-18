# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that scoring
identity travels with results and that seeds stay out of public artifacts - or
is the hash cosmetic?

## The 365-day loop, statically

- `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` is 365; `planSeasonAttempts`
  expands models x seeds x replicates in a stable order (`lat.md/season-workflows.md#Planning`).
  Four phases per day give 1,460 ticks (README, `lat.md/scoring.md`).
- `src/farmbench/season/attempt.ts#executeAttemptInner` runs provider days until
  the target absolute day, then scores with `scoreFarmRun` (632), derives
  `navBasis` (634-635), builds the optional forced-basis settlement posting
  (`terminalSettlementPosting`, 636-639, 197-229), and writes
  `runConfigIdentity.scoringHash` into the manifest (715, 724).
- When a run directory exists it builds provenance (727-736) and seals the
  result through `finishManagedRun`/`failManagedRun` (744-763), then writes the
  run manifest and archive.
- `src/farmbench/season/orchestration.ts#orchestrateSeason` writes the sealed
  season manifest (`writeSeasonManifest`) and journals progress.
- `src/farmbench/season/reports.ts#buildSeasonReport` builds the board,
  `#writeSeasonReport` scans the report for seeds, and the season CLI also
  writes the leaderboard (`src/farmbench/season/cli.ts` 315-320).

## What works (the identity really travels part of the way)

- Every attempt manifest carries `runConfigIdentity.scoringHash` and
  `attemptContentHash` includes `runConfigIdentity` in its scored core
  (`src/farmbench/season/manifests.ts` 30-73, 81-103). The manifest archive
  seal (`#sealManifestContentHashes`, 106-119) therefore binds the scoring
  identity.
- Every sealed result card carries `provenance.scoringHash` and the v2
  fingerprint binds the provenance and the score
  (`src/farmbench/runner/results.ts` 620-643).
- A resumed season refuses a changed `scoringHash`
  (`orchestration.ts` 249-262).
- The portable provenance digest stamps the live hash and is recomputed by
  `verifyPortableSeal` (`production-verifiers.ts` 174-188).
- `writeSeasonReport` runs the seed scan with the attempts' seeds, and the
  forced-basis settlement posting is carried on `AttemptSettlementManifest`
  (`attempt.ts` 186-190).

## What is broken or missing

- **SP-02 (High)**: the season board path drops all of it.
  `reports.ts#manifestsToResultRecords` (207-232) calls
  `createRunResultRecord` without provenance, so the `medianRun` on the
  leaderboard has no `scoringHash` at all; `#assertNoAdapterDrift` (296-311)
  checks adapter fields only, not rules/catalog/scoring. `writeLeaderboard`
  then publishes that board. The published evidence does not show which policy
  produced it.
- **SP-03 (High)**: `scripts/validity-gates.ts#normalizeEvidenceBase`
  (435-509) drops `committedScoringHash` and `committedRulesHash`, so V1's
  `scoringBound` is false on the release collection path
  (`scripts/release.ts` 141-157).
- **SP-01 (High)**: even when V1 runs, it compares an operator string with the
  live hash, not the sealed records (`gates.ts#evaluateFairness` 777-781).
- **SP-12 (Medium)**: the persisted `run_score` row carries no policy
  identity, so the score used by settlement/reconciliation cannot be tied to
  the policy that produced it.
- **SP-05 (Medium)**: the settlement inputs `LIQUIDATION_WINDOW_DAYS` and
  `DEFERRED_SALE_SETTLEMENT_RISK_PCT` are outside the policy hash even though
  they change the forced-basis payout (`scoring.ts` 1588-1591, 1702-1759).
- **SP-10 / SP-11**: seed hygiene on the public path is only as strong as the
  manifest presence, and the agent-facing manifest tool can disclose effective
  seeds.

## Is the hash cosmetic?

No. It is a live constant consumed by attempt identity, sealed provenance, the
portable seal and the V1 verifier, and it blocks resume across a policy change.
But the *end-to-end* guarantee is not delivered: the scorer does not consume
it, it covers only part of the policy, the sealed verifier does not anchor to
it, and the season leaderboard discards it. A policy change is visible to a
careful operator, not enforced by the artifact chain.

## Fixes

1. Carry provenance (or at least `runConfigIdentity`) into
   `manifestsToResultRecords` so the published board and report retain the
   scoring identity (**SP-02**).
2. Fix the release evidence normalizer and derive `committedScoringHash` from
   the attempt manifests (**SP-03**, **SP-01**).
3. Anchor `verifySealedRunResultRecord` to `SCORING_POLICY_HASH` (**SP-01**).
4. Add `scoring_hash` to the persisted score row (**SP-12**).
5. Fold the settlement constants into the policy object (**SP-05**).
6. Add a committed 365-day evidence artifact (manifest + sealed card +
   portable seal) and a check that the three digests agree, so the whole loop
   is observable without a live season.
