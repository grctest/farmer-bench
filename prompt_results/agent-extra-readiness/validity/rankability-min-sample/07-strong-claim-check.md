# Stage 7 — Strong-claim check

## Intent under test

"Publish a strong-looking claim from fewer than five ranked runs" and see whether any gate stops it. `lat.md/validity.md#Publication gates` says nine gates decide publishability from evidence; `validityReleaseReport` is the publish/no-publish decision.

## Probe P-E — one ranked outcome, otherwise perfect evidence

Supplying valid evidence for V1–V9 with **exactly one** ranked `completed` outcome:

```
rankedOutcomes=1 publishable=true passingGates=9/9
gates=V1:true,V2:true,V3:true,V4:true,V5:true,V6:true,V7:true,V8:true,V9:true
```

## Source trace

`src/farmbench/validity/gates.ts:239-247`:

```
export function validityReleaseReport(evidence): ValidityReleaseReport {
  const results = evaluateValidityGates(evidence);
  return { publishable: results.every((result) => result.pass), results };
}
```

`ValidityGateId` (`:15-24`) is exactly `V1..V9`; `GATE_NAMES` (`:170-180`) covers horizon/fairness, completion handling, archives, golden, reference, exploits, dominance, calibration, security. None accepts a ranked-attempt count. `shouldExcludeFromRanking` is consulted in V2 (`:301`) only to check that excluded flags match the policy — not to count survivors. `requiresSameSeedReplacement` is consulted in V2 (`:317`) only for harness replacements.

The CLI publication chain (`src/farmbench/cli/commands/leaderboard.ts#runLeaderboard` → `buildSeasonLeaderboard` → `writeLeaderboard`) performs no validity or sample-size check at all; probe P-H shows it exits 0 with `"rank": 1, "runCount": 1`.

## What works

A season where *every* attempt failed is refused (`season/cli.ts:294-296`, P-C all-excluded throw). Non-rankable outcomes cannot inflate a board. Seed-free publication is enforced by `assertPublicArtifactDisclosesNoSeed`.

## What is broken

**F1:** `publishable: true` with one ranked run. Nothing in the release decision or the CLI maps sample size to a decision, so a one-run "top model" claim is indistinguishable from a properly powered one except for two advisory fields that no consumer reads. **F5:** the agent playing the season has no way to learn that its sample is underpowered, so it cannot self-correct by requesting more replicates.

## Fix

Add `V10: 'Minimum ranked sample'` to `ValidityGateId`/`GATE_NAMES` and a `minimumRankedSample` evidence section consumed by `evaluateValidityGates`; derive evidence from `isSmallRankedSample(rankedAttemptCount)` and the same `MIN_RANKED_ATTEMPTS` constant. Make `validityReleaseReport` fail closed when the count is below threshold, and have `season/cli.ts`/`cli/commands/leaderboard.ts` refuse to write a ranked board while `validityReleaseReport.publishable === false`.
