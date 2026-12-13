# Stage: one-run rank

Design intent: `lat.md/design-decisions.md#Gameability resistance` explains why a one-run win must not be publishable. The prompt asks that a one-attempt board must not publish a rank.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `buildLeaderboard` and the `validity`/`leaderboard` CLI. |
| Reachable | Yes | a one-entry board file. |
| Executed | Yes | `readRankedAttemptCount` (`src/farmbench/validity/publish-gate.ts:172-187`), `warnSmallBoard` (`src/farmbench/cli/commands/leaderboard.ts:18-44`). |
| Effective | Yes | a one-run board yields count 1, V10 fails; `buildLeaderboard` throws below 5 (`src/farmbench/runner/results.ts:1141`). |
| Observable/recoverable | Yes | the CLI warning names the count and the V10 minimum (`leaderboard.ts:36-41`); the leaderboard marks `smallSample` (`results.ts:1195`). |
| Settled/durable | Yes | V10 is injected on the publish path (`publish-gate.ts:153-160`). |
| Repeatable/economical | Yes | deterministic. |

## Per-stage trace

- **Board read:** counts only entries whose `runCount` is a safe integer, then `Math.min`, else 0 (`publish-gate.ts:172-187`).
- **V10:** count 1 < 5 fails (`src/farmbench/validity/gates.ts:570-583`).
- **Leaderboard build:** throws `Cannot publish a leaderboard with fewer than 5 ranked attempts per model` (`results.ts:1141`).
- **Combined board:** a large run plus a tiny one is gated by the minimum (`publish-gate.ts:172-187`).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/validity/publish-gate.ts#readRankedAttemptCount`, `src/farmbench/runner/results.ts#buildLeaderboard`.
- **Evidence class:** source-verified.

## Notes

A one-run rank cannot publish through the real gate. The parsing gap (F48-3) is that an entry with a null/invalid `runCount` is dropped rather than treated as zero, so a mixed board can pass on the strength of its valid entries.
