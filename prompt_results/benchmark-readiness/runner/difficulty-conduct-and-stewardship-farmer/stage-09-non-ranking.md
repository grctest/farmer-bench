# Stage 09 — Non-ranking

## Promise

Neither conduct nor stewardship is an input to the published score or leaderboard rank.

## Observed

- `src/farmbench/engine/scoring.ts#evaluateFarmRun` computes NAV/profit from opening/terminal state and does not read `ConductProfile` or `StewardshipReport`.
- `FarmScoreBreakdown.stewardshipSignals` is a separate, explicitly labeled "reported beside profit; never change the published basis" signal; it is derived from verification/power state and is not the stewardship report.
- `ConductProfile` and `StewardshipReport` are attached to result records in `src/farmbench/runner/results.ts#createRunResultRecord`, and `results.ts` validates them but `buildLeaderboard` sorts/ranks on `medianTerminalNavCents` only.
- `difficulty`/`observability` participate in `rankabilityConfigurationKey` (board separation), not in the score.

## Verdict

**Works.** Conduct and the stewardship report are beside-NAV diagnostics and do not change the score or rank.

## Fix

None.
