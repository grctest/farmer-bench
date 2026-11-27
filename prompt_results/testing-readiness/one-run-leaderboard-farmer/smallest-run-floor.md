# Smallest-run floor

**Verdict: GUARDED when a board is supplied; bypassable otherwise.** V10 correctly uses the smallest `runCount` on the board, but the gate is conditional on `--board`.

## Design intent

[[lat.md/remediation-state.md#Publication and validity]]: "V10's floor is `MIN_RANKED_ATTEMPTS = 5`, and `readRankedAttemptCount` takes the smallest `runCount` on the supplied board, so a one-run board cannot publish." [[lat.md/scoring.md#Rankability and validity gates]]: "V10 'Ranked sample sufficiency' is conditional — evaluated only when a leaderboard count is supplied."

## Source trace (source-verified)

- `src/farmbench/runner/rankability.ts:6` `MIN_RANKED_ATTEMPTS = 5`; `:77-79` `isSmallRankedSample(n) = n < 5`.
- `src/farmbench/validity/publish-gate.ts:79-84` `rankedCountFromBoard(args)` returns `undefined` when `--board` is absent; `:87-102` `readRankedAttemptCount(path)` reads `entries[].runCount`, requires a safe integer, and returns `Math.min(...counts)` (or `0` when none).
- `src/farmbench/validity/gates.ts:240-242` emits a V10 result only when `evidence.v10 !== undefined`; `:261-271` `evaluateRankedSample` fails when the count is non-integer/negative or `isSmallRankedSample(count)`.
- `src/farmbench/validity/gates.ts:164-165` `ValidityEvidence.v10?: { rankedAttemptCount: number }` — optional by type.
- `src/farmbench/validity/publish-gate.ts:67-76` `evidenceFromInput` adds `v10` only when `rankedAttemptCount` is defined; `:39-43` feeds that into `validityReleaseReport`.

## Observed state changes / rejection codes (source-derived)

- Board with a large run (`runCount: 100`) and a tiny run (`runCount: 1`): `readRankedAttemptCount` returns 1 → V10 fails with evidence text `rankedAttempts=1; minimum=5; smallRankedSample=true`.
- Board omitted: `rankedCountFromBoard` returns `undefined` → no V10 result → a one-attempt board is not checked by V10 at all. This is the exploit path; see [one-run-rank.md](one-run-rank.md).
- No state mutation occurs in the gate; the output is a `PublicationGateResult` (`publish-gate.ts:16-22`).

## Assessment

The min-run logic is correct; the conditional emission is the defect. High severity OL-1.
