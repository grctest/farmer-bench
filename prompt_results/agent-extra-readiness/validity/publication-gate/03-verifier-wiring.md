# 03 — Verifier wiring

## Question

Are independent verifiers actually constructed and injected into the release path, or left null?

## Live constructor

`createProductionVerifiers` ([production-verifiers.ts:111](/workspace/farmer-bench/src/farmbench/validity/production-verifiers.ts:111)) builds a real verifier object from operator inputs:

- `recomputeCommittedSeedSetHash` from `commitSeasonSeed(seed, salt)` and `verifyCommitment` from `verifySeasonSeed`.
- `verifyArchive` from `verifyRunArchiveManifest` plus a fresh `archive.json` root read.
- `verifySecurity` from the live `capabilityEnforcementReport`, `verifyCoverage`/`verifyExploits` from the live suites, `verifyDominance` from `collectDominanceEvidence(4)`, `verifyReference` from the committed reference artifact, `verifyOperatorEvidence` from the operator file re-hash.
- `verifyFairness` from `fairnessRecomputationFromAttempts(input.attempts)`.
- `verifyExecutedCoverage` / `verifyNightly` only when `collectHarnessEvidence` is true ([production-verifiers.ts:143](/workspace/farmer-bench/src/farmbench/validity/production-verifiers.ts:143)).

## Live callers

- `evaluatePublicationGate` -> `createProductionVerifiers({...verifierInputFromArgs(args, env)})` -> `validityReleaseReport` ([publish-gate.ts:114](/workspace/farmer-bench/src/farmbench/validity/publish-gate.ts:114), [:128](/workspace/farmer-bench/src/farmbench/validity/publish-gate.ts:128)).
- `farmbench validity` / `farmbench publish` -> `evaluatePublicationGate` ([cli.ts:293](/workspace/farmer-bench/src/farmbench/cli.ts:293)).
- `scripts/validity-gates.ts` `--collect` -> `createProductionVerifiers({...productionInputFromArgs(args), collectHarnessEvidence: true})` ([scripts/validity-gates.ts:700](/workspace/farmer-bench/scripts/validity-gates.ts:700)).
- `scripts/validity-gates.ts` `--self-check` -> production verifiers with `collectHarnessEvidence: true` ([scripts/validity-gates.ts:406](/workspace/farmer-bench/scripts/validity-gates.ts:406)).
- `season/cli.ts` -> `createProductionVerifiers({seasonSeed, archiveDirectories})` ([season/cli.ts:317](/workspace/farmer-bench/src/farmbench/season/cli.ts:317)).
- `scripts/release.ts` -> `validity-publish` step forwards `--collect-harness` ([scripts/release.ts:162](/workspace/farmer-bench/scripts/release.ts:162)).

## Null rejection

`ValidityVerifiers` fields stay optional in the type for unit tests, but every gate treats a missing or null hook as a failure, and `validityReleaseReport` takes `verifiers` as a required positional argument ([gates.ts:702](/workspace/farmer-bench/src/farmbench/validity/gates.ts:702)). Runtime confirmation is in [05-fail-closed-probe.md](05-fail-closed-probe.md).

## Wiring gaps found

1. **V10 has no verifier outside the publish CLI.** `verifyRankedAttemptCount` is only assigned in `evaluatePublicationGate` ([publish-gate.ts:125](/workspace/farmer-bench/src/farmbench/validity/publish-gate.ts:125)). The release `validity-gates --collect` path ([scripts/validity-gates.ts:700](/workspace/farmer-bench/scripts/validity-gates.ts:700)) never supplies one, so V10 always reports `recomputed=unavailable` there.
2. **Season path leaves three verifiers null.** `season/cli.ts:317` passes no `attempts` and no `collectHarnessEvidence`, so the runtime probe `bun /tmp/pubgate/probe-season-path.ts` showed `fairness: null`, `nightly: null`, `executedCoverage: null`, and:
   - `V1` -> `fairness=unavailable`
   - `V11` -> `blocked=true ... recomputed=unavailable`
   - `V13` -> `executed=unavailable`
3. **Release `--collect` cannot verify V10** and therefore its `publishable` flag (used by `scripts/release.ts:313`) can never be true.

## Fixes

- Move the ranked-attempt verifier into `createProductionVerifiers` (input `attempts`/`board`) so every release caller gets it, instead of only `publish-gate.ts`.
- Pass `attempts` and `collectHarnessEvidence: true` from `season/cli.ts` where publication is intended, or have `season` stop claiming publication.
- Add a single `verifierWiringReport()` helper that lists which verifier hooks are non-null so the agent and tests can assert completeness.

## Status

- Evidence class: `source-verified` + `runtime-probed` (season-like verifier construction)
- Outcome: verifiers are wired on `publish` and `--collect`; V10 and the season path are incomplete

