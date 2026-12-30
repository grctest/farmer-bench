# 06 — Release report

## Question

Trace the aggregate release report; is publication denied when any required verifier is absent?

## Aggregate report

`validityReleaseReport` ([gates.ts:702](/workspace/farmer-bench/src/farmbench/validity/gates.ts:702)):

```ts
const results = evaluateValidityGates(evidence, verifiers);
const passedIds = results.filter(r => r.pass).map(r => r.id);
return {
  publishable: results.every(r => r.pass) && isStrictReleaseProfile(passedIds),
  results,
};
```

`isStrictReleaseProfile` requires all 13 ids ([gates.ts:384](/workspace/farmer-bench/src/farmbench/validity/gates.ts:384)). Omitting a conditional V10–V12 evidence section is therefore never a pass.

`evaluatePublicationGate` ([publish-gate.ts:86](/workspace/farmer-bench/src/farmbench/validity/publish-gate.ts:86)) combines the report with `productionVerifiersSatisfied` ([production-verifiers.ts:251](/workspace/farmer-bench/src/farmbench/validity/production-verifiers.ts:251)) and `validityEvidenceComplete` ([evidence.ts:430](/workspace/farmer-bench/src/farmbench/validity/evidence.ts:430)):

```ts
allowed = report.publishable && verifiersSatisfied && evidenceComplete
       && !strictProfileFailed && !catalogProvenanceFailed
       && !operatorEvidenceFailed && !rerunFailed && !baselineFailed
```

## Observed report (seed-independent fixture through CLI)

`farmbench validity --evidence /tmp/pubgate/evidence.json --profile strict` -> exit 1:

```
allowed: false
reason: gates failed: V1,V3,V5,V8,V13,V10,V11
publishable: false
evidenceComplete: false
```

The denial reason names the failing ids and each `ValidityGateResult` carries its own evidence string (e.g. `V3: failed archives (verifier present): run-1`).

## Broken link in the release aggregate

`scripts/release.ts` uses the `--collect` output's `publishable` to decide whether to write `dist/release.json` ([release.ts:471](/workspace/farmer-bench/scripts/release.ts:471)) and fails with `blockedBy = 'release-evidence'` otherwise ([release.ts:313](/workspace/farmer-bench/scripts/release.ts:313)). That collection can never be publishable because:

1. `scripts/validity-gates.ts` `runCollection` ([scripts/validity-gates.ts:700](/workspace/farmer-bench/scripts/validity-gates.ts:700)) builds `production.verifiers` without `verifyRankedAttemptCount`; V10 therefore cannot pass (it is present in the evidence or absent from the strict profile).
2. `scripts/release.ts` passes no `--board`/`--attempts` to the `validity-gates` step (`releaseSeasonArgs()` with default `false`, [release.ts:142](/workspace/farmer-bench/scripts/release.ts:142)); `productionInputFromArgs` ([scripts/validity-gates.ts:528](/workspace/farmer-bench/scripts/validity-gates.ts:528)) only maps seed and archive dirs.
3. V8 is also red on the current tree (three open blockers).

## Fixes

- Add `verifyRankedAttemptCount` to `createProductionVerifiers` and wire board/attempts into the `validity-gates --collect` step.
- Make `validityReleaseReport` take a required `verifiers` argument (already does) and expose a `missingVerifiers` list in the report for agents.

## Status

- Evidence class: `source-verified` + `runtime-probed` (CLI report)
- Outcome: aggregate report fails closed, but the shipped release aggregate can never become publishable

