# Stage 6 - Version binding

How does a version change alter the sealed binding identity without editing a
runtime knob?

## The propagation chain

`SCORING_POLICY_VERSION` (`src/farmbench/engine/scoring.ts`:1111) is the
`version` field of `SCORING_POLICY_HASH` (1122-1132). Changing the string changes
the hash, which then propagates:

1. `src/farmbench/season/attempt.ts#attemptRunConfigIdentity` (84-112) writes
   it into `AttemptRunConfigIdentity.scoringHash` on every manifest.
2. `src/farmbench/season/orchestration.ts#orchestrateSeason` (249-262) compares
   every resumed manifest's identity against the live one and throws
   `Cannot resume season with a changed scoringHash` on mismatch. This is a
   real blocking behavior.
3. `src/farmbench/season/attempt.ts#buildAttemptProvenance` (368-425) seals it
   into `ResultProvenance.scoringHash`.
4. `src/farmbench/runner/results.ts#resultProvenanceFingerprint` (607-611) and
   `#sealedResultFingerprint` (620-643) fold the provenance into both seals.
5. `#portableProvenanceFields` (691-715) stamps the live hash into the portable
   seal, recomputed by `src/farmbench/validity/production-verifiers.ts#verifyPortableSeal`
   (174-188).
6. `src/farmbench/validity/gates.ts#evaluateFairness` (777-781) compares
   `committedScoringHash` with the live hash from
   `production-verifiers.ts#createProductionVerifiers` (120, 147).

## What works

- The version is inside the digest, so a version bump changes every new
  manifest identity, every new sealed card, and the portable seal.
- Resume refuses to mix a pre-bump manifest with a post-bump season.
- `buildLeaderboard` refuses to mix records whose provenance identities differ,
  so old and new cards cannot share one board (`results.ts` 1187-1210).

## What is broken or missing

- The version is not a field of `ResultProvenance` (`results.ts`
  `ResultProvenanceSchema` 196-253). A sealed card carries only the opaque
  `scoringHash`; nothing in the artifact says "farmbench-scoring-v3".
- `SCORING_POLICY_VERSION` has no reader outside the hash definition, and no
  tool/view publishes it.
- No check enforces a version bump when scoring semantics change. The comment
  at 1118-1120 says to bump it, but `scripts/release.ts` only checks engine-code
  changes against `ENGINE_VERSION` (see `lat.md/validity-evidence.md#Errata and retention`);
  nothing compares `src/farmbench/engine/scoring.ts` changes with
  `SCORING_POLICY_VERSION`.
- There is no committed expected value for the hash anywhere in `src/` or
  `scripts/`; the digest is always recomputed from the current source, so it can
  never detect drift by itself. V1 needs an operator-supplied
  `committedScoringHash`, and the release collection script drops it
  (**SP-03**, `scripts/validity-gates.ts#normalizeEvidenceBase` 435-509).
- Old seals are not invalidated by a version bump: because the seal is
  self-consistent, a card sealed under v3 still verifies under v4. Only V1 (if
  correctly fed) or a board-identity comparison rejects it (**SP-01**).

## Fixes

1. Add `scoringVersion: Type.Optional(Type.String())` to
   `ResultProvenanceSchema` (and the attempt identity), keeping
   `scoringHash` mandatory. The seal then carries the human-readable version
   beside the digest.
2. Add a release check: if `git diff` touches `engine/scoring.ts` or any module
   whose constants enter `SCORING_POLICY_INPUTS`, require a changed
   `SCORING_POLICY_VERSION`.
3. Commit an expected `SCORING_POLICY_HASH` (or version) to `release-manifest.json`
   and have `scripts/release.ts` fail when the live value differs without an
   explicit rerun flag.
4. Anchor `verifySealedRunResultRecord` to the live hash (SP-01) so an old seal
   fails at the record level, not only at V1.
