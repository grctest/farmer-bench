# Rankability and minimum sample audit

Lens: only rankable outcomes enter leaderboards, and small samples cannot be
published as strong results.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) |
| 2 Outcome classification | [02-outcome-classification.md](02-outcome-classification.md) |
| 3 Exclusion check | [03-exclusion-check.md](03-exclusion-check.md) |
| 4 Failed-attempt handling | [04-failed-attempt-handling.md](04-failed-attempt-handling.md) |
| 5 Leaderboard build | [05-leaderboard-build.md](05-leaderboard-build.md) |
| 6 Small-sample probe | [06-small-sample-probe.md](06-small-sample-probe.md) |
| 7 Strong-claim check | [07-strong-claim-check.md](07-strong-claim-check.md) |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Rankability is one shared predicate and the season/CLI path blocks small
samples by default (V10 too). The raw `buildLeaderboard` only annotates unless
`publication: true`, and a harness-error replacement is accepted by V2 on a
link-back alone even when its seed differs.

## Sources read

`lat.md/scoring.md#Rankability and validity gates`,
`lat.md/season-workflows.md#Reports`; code:
`src/farmbench/runner/rankability.ts`, `src/farmbench/runner/results.ts`
(`buildLeaderboard`), `src/farmbench/season/reports.ts`,
`src/farmbench/season/manager.ts#replaceHarnessFailedAttempt`,
`src/farmbench/season/cli.ts`, `src/farmbench/validity/gates.ts#evaluateOutcomes`.
