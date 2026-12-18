# Stage 3 - Verifier wiring

Are independent verifiers actually constructed and injected into the release
path, or left null?

## What the docs promise

- `lat.md/validity.md#Independent verifiers` (line 67): gates accept verifiers
  so evidence is recomputed, not trusted; V1, V3, V9 and V13 fail closed without
  them. V1 binds the rules hash, the scoring hash and the seed-set commitment;
  V9 recomputes the tool boundary and secret scan; V13 recomputes exploit and
  metamorphic coverage. "All hooks are optional in the input type so unit tests
  can exercise gates without I/O; the release path supplies them from
  `src/farmbench/validity/production-verifiers.ts#productionVerifiersSatisfied`."
- `lat.md/validity.md#Publication and validity` (line 75): V1 requires the
  committed seed-set hash to be independently recomputed and all five run knobs
  non-null.
- `lat.md/validity-evidence.md#Automated evidence assembly` (line 94):
  `#collectExecutedCoverageEvidence` adds the execution-based path by running the
  executed exploit suite, requiring executed margin-holding results and strict
  metamorphic coverage alongside the four engine probes.

## What the code does

`src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`
(95-172) constructs:

| Verifier | Source | Notes |
| --- | --- | --- |
| `recomputeCommittedSeedSetHash` | `commitSeasonSeed(seasonSeed, salt)` (103-104) | operator seed from `--season-seed`/env |
| `verifyArchive` | `verifyRunArchiveManifest` + `readRootHash` (105-107, 190-216) | re-verifies each manifest |
| `recomputeCommittedRulesHash` | `--rules-hash`/env (108-111) | operator-supplied, not derived |
| `recomputeCommittedScoringHash` | `SCORING_POLICY_HASH` (120) | live |
| `verifySecurity` | `capabilityEnforcementReport` over the live registry (112-119) | live |
| `verifyCoverage` | `collectCoverageEvidence()` (121) | static coverage |
| `verifyExploits` | `collectExploitSuiteEvidence()` (122) | static + frontier probes |
| `verifyFairness` | `fairnessRecomputationFromAttempts(input.attempts ?? [])` (123) | only when `--attempts` is passed |
| `verifyDominance` | `collectDominanceEvidence(4)` (124) | live |
| `verifyExecutedCoverage` | `executedCoverage` (152) | **null unless `collectHarnessEvidence`** |
| `verifyNightly` | `nightly` (151) | **null unless `collectHarnessEvidence`** |

`collectHarnessEvidence` defaults to false (125-126). `verifyProfileParity` is
never constructed, and `requireProfileParity` is never set
(`src/farmbench/validity/gates.ts#ValidityVerifiers`, 131-162).

Wiring into the live paths:

- `src/farmbench/cli.ts#runCli` (275-314) calls
  `#evaluatePublicationGate(args.slice(1), environment, profile)`.
  `#evaluatePublicationGate` (`src/farmbench/validity/publish-gate.ts`, 63-149)
  builds production verifiers from `--season-seed`, `--attempts`,
  `--archive-dir`, `--rules-hash`, `--secret`, `--public-payload` and
  `--collect-harness` (`#verifierInputFromArgs`, 212-260), then adds
  `verifyRankedAttemptCount` from `--board` (87-90).
- `scripts/validity-gates.ts#main` (146-168) builds production verifiers with
  `collectHarnessEvidence: true` for a plain evidence file, but
  `#runCollection` (588-709) builds them **without** it (681-683).
- `scripts/release.ts#RELEASE_COMMANDS` (118-191) runs
  `validity:gates --collect` (141-157) and then
  `farmbench publish --evidence ... --collect-harness` (158-170).

## What works

- Archive verification is genuinely recomputed: `verifyArchive` re-runs
  `verifyRunArchiveManifest` and re-reads the manifest root, and V3 fails every
  archive when the verifier is absent (`src/farmbench/validity/gates.ts`,
  `#evaluateArchives`, 881-914).
- V9 is recomputed from the live registry rather than a constant
  (`#evaluateSecurity`, 1072-1095; `capabilities.ts#measureToolBoundary`, 289-302).
- V6 and V7 are re-executed by the production verifier and compared to the
  submitted evidence (`#evaluateExploits`, 949-972; `#evaluateDominance`,
  981-999).
- The scoring hash is the live `SCORING_POLICY_HASH`, not a caller value.
- Null verifier *results* fail closed at every verifier-backed gate (see
  [05-fail-closed-probe.md](05-fail-closed-probe.md)).

## What is broken or missing for an AI agent

### PG-02 (High) - The release collection step can never be publishable because executed coverage is never collected

`scripts/validity-gates.ts#runCollection` calls `createProductionVerifiers`
without `collectHarnessEvidence`, so `verifyExecutedCoverage` returns `null`
(`src/farmbench/validity/production-verifiers.ts`, 125-136, 152). V13 is always
emitted and `#evaluateCoverage` (`src/farmbench/validity/gates.ts`, 1098-1129)
requires `executed !== null` and `engineExploitsComplete`, so V13 always fails in
collection. `#runCollection` then returns 1 (`scripts/validity-gates.ts`,
707-708), and `scripts/release.ts#runReleaseWorkflow` stops at the first
non-zero step (291-303) - before the publish, nightly, reference, golden and
smoke steps. The later `release-evidence` check (304-313) can never be reached
with a publishable collection either.

- Chain: `scripts/release.ts#RELEASE_COMMANDS` -> `scripts/validity-gates.ts#runCollection`
  -> `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`
  (no harness) -> `src/farmbench/validity/gates.ts#evaluateCoverage`.
- Fix: collect executed coverage (and nightly) in `runCollection`, or make the
  collection's release report run with the same verifier input as
  `farmbench publish --collect-harness`; alternatively split collection from
  publication so a non-publishable evidence bundle is not exit 1.

### PG-03 (High) - The release publish invocation cannot approve: strict profile with no board, no attempts and no V11/V12 evidence

`farmbench publish` defaults to the strict profile
(`src/farmbench/cli.ts`, 277-280), which requires all thirteen gates to be
present and passing (`src/farmbench/validity/gates.ts#isStrictReleaseProfile`,
357-361; `src/farmbench/validity/publish-gate.ts`, 94-97). The release command
passes only `--evidence` and `--collect-harness` (`scripts/release.ts`,
158-170):

- no `--board` -> `#evidenceFromInput` injects `v10 = 0`
  (`publish-gate.ts`, 172-183) and V10 fails as a small sample;
- no `--attempts` (and no `--season-seed`) -> `verifyFairness` is null and V1
  fails (`production-verifiers.ts`, 123, 219-238);
- no `nightly` or `disclosure` section in the collected evidence -> V11 and V12
  are absent from the result set and strict fails.

- Chain: `scripts/release.ts#RELEASE_COMMANDS` -> `src/farmbench/cli.ts#runCli`
  -> `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` ->
  `src/farmbench/validity/gates.ts#isStrictReleaseProfile`.
- Fix: pass `--board`, `--attempts` and `--season-seed` (or `FARMBENCH_SEASON_SEED`)
  from the season artifacts; feed the nightly artifact and disclosure evidence
  into the evidence file before publish; or invoke `--profile default` when
  only mandatory gates are intended.

### PG-04 (Critical) - V1's "independent seed-set commitment" is not bound to the attempt manifest's seed set

There are three different seed-set digests in play:

1. `commitSeasonSeed(seed, salt)` = raw `sha256(salt NUL seed)`
   (`src/farmbench/engine/season-seed.ts`, 17-22) - used by the V1 verifier.
2. `canonicalHash({domain:'farmbench-fairness-seed-set-v1', seeds})`
   (`src/farmbench/validity/evidence.ts#fairnessRecomputationFromAttempts`,
   193-212) - the manifest-derived model seed-set hash.
3. `canonicalHash({seasonId, seeds})`
   (`src/farmbench/season/manager.ts#commitSeasonSeedSet`, 103-117) - the season
   fingerprint printed by the season CLI.

`src/farmbench/validity/gates.ts#evaluateFairness` (713-835) requires each
evidence model's `seedSetHash` to equal `committedSeedSetHash` (mismatches,
727-740) and requires the verifier's commitment to equal it (741-747). But its
`fairnessVerified` term (793-810) only requires the recomputed models' hashes to
agree *with each other* - it never compares them to `committedSeedSetHash`.
Consequently a season whose attempts used a different seed set still passes V1
as long as inspection probability and stance agree. The unit fixture
`tests/unit/validity/mandatory-gates-fail-closed.test.ts` (lines 20, 37-60, 83-112)
demonstrates the shape: the evidence models carry `commitSeasonSeed(...)` while
the recomputation hashes the real attempt seeds, and V1 passes.

- Chain: `src/farmbench/cli.ts#runCli` -> `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`
  (91) -> `src/farmbench/validity/gates.ts#validityReleaseReport` -> `#evaluateValidityGates`
  (509-521) -> `#evaluateFairness`; recomputation from `--attempts` through
  `publish-gate.ts#fairnessAttemptsFromManifest` (267-300) -> `season/manifests.ts#isSeasonManifestBundle`.
- Fix: make `fairnessVerified` require every recomputed `seedSetHash` to equal
  `evidence.committedSeedSetHash`, and use one commitment scheme end to end
  (preferably the domain-tagged canonical hash of the sorted effective seed
  set, with `commitSeasonSeed` kept only for operator disclosure).

### PG-10 (Medium) - V1's "run knobs pinned" only checks non-null and mutual equality; most fairness facts are never recomputed

`#evaluateFairness` compares `difficulty`, `observability`, `perturbation`,
`startStateHash`, `promptHash`, `toolsHash` and `settingsHash` only across the
evidence models (`mismatches`, 727-740) and checks they are non-null
(`knobsSet`/`knobsPresent`, 748-759). None is compared to the run or season
manifest, even though `AttemptManifest`
(`src/farmbench/season/orchestration.ts`, 70-148) carries
`promptTemplateHash`, `modelSettings`, `conduct` and `runConfigIdentity` with
rules/catalog/scoring hashes, difficulty, observability and perturbation. The
rules hash verifier is the operator-supplied `--rules-hash`
(`production-verifiers.ts`, 108-111), not a derived value.
`stanceSeparability` defaults to pass when absent
(`gates.ts`, 782-783), so the stance-separation check is silently skipped unless
the caller supplies it; `#buildStanceSeparabilityReport`
(`src/farmbench/runner/conduct.ts`, 508) has no release caller.

- Fix: extend `FairnessAttemptInput` (or add a richer recomputation) to carry
  the manifest's prompt/settings/difficulty/observability/perturbation/rules
  facts and compare them per model; treat absent `stanceSeparability` as a
  failure on the release path.

### PG-15 (Medium) - The seed-strict publication writer has no live caller

`src/farmbench/runner/results.ts#writeLeaderboardStrict` (1557-1597) and
`#commitPublicationSeedsStrict` (1542-1554) enforce a publication manifest and
strict seed hygiene. They are re-exported by
`src/farmbench/validity/disclosure.ts` (24-27) but only called from each other.
The live writers use the weaker `#writeLeaderboard` (1504-1540):
`src/farmbench/season/cli.ts` (line 319) and
`src/farmbench/cli/commands/leaderboard.ts` (line 67).

- Fix: route season and leaderboard publication through
  `writeLeaderboardStrict`, or delete the strict variant and fold its checks
  into `writeLeaderboard`.

### PG-21 (Low) - Verifiers and gates are evaluated more than once per decision

`#evaluatePublicationGate` calls `#validityReleaseReport`
(`src/farmbench/validity/publish-gate.ts`, 91) and then
`#validityEvidenceComplete` (`src/farmbench/validity/evidence.ts`, 417-426),
which calls `#validityReleaseReport` again. Within one
`#evaluateValidityGates`, `verifyNightly` and `verifyExecutedCoverage` are each
invoked twice (`gates.ts`, 485-488 and 644-668 / 1098-1129). Production
closures are cached today, but any live (uncached) verifier - the nightly
harness in particular - would run multiple times per decision.

- Fix: evaluate once and pass the report into the completeness check; cache
  verifier results inside `evaluateValidityGates`.
