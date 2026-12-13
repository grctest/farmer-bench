# Stage: small sample

Design intent: `lat.md/validity.md#Publication gates` V10 and `lat.md/scoring.md#Rankability and validity gates` say a small ranked sample cannot publish a rank. The prompt asks that the V10 gate uses the smallest `runCount` with a floor of five.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | V10 result in `validityReleaseReport`; board CLI warning. |
| Reachable | Yes | any ranked board. |
| Executed | Yes | `evaluateRankedSample` (`src/farmbench/validity/gates.ts:570-583`). |
| Effective | Yes at the publish gate | `MIN_RANKED_ATTEMPTS = 5`, `isSmallRankedSample = count < 5` (`src/farmbench/runner/rankability.ts:9`, `:100-102`). |
| Observable/recoverable | Yes | evidence string names the count and the minimum (`gates.ts:577-582`). |
| Settled/durable | Yes | `evaluatePublicationGate` injects V10 from the board minimum (`src/farmbench/validity/publish-gate.ts:153-160`). |
| Repeatable/economical | Yes | deterministic. |

## Per-stage trace

- **Floor:** `MIN_RANKED_ATTEMPTS = 5` (`rankability.ts:9`).
- **Smallest run:** `readRankedAttemptCount` returns `Math.min(...counts)` or 0 when none (`publish-gate.ts:172-187`); the leaderboard warning does the same (`src/farmbench/cli/commands/leaderboard.ts:18-44`).
- **V10:** invalid or < 5 fails with `smallRankedSample=true` (`gates.ts:570-583`).
- **Rankability:** `isRankable` and `isSmallRankedSample` share the constant (`rankability.ts:88-102`).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/runner/rankability.ts#isSmallRankedSample`, `src/farmbench/validity/gates.ts#evaluateValidityGates`.
- **Evidence class:** source-verified.

## Notes

A board mixing one large run with a tiny one is correctly gated by the minimum - but only for entries that carry a valid `runCount`; invalid entries are silently dropped (F48-3).
