# Stage 6 — Small-sample probe

Publish with fewer than five ranked runs: is the result blocked or only annotated `smallSample`?

**Runtime result [R]: only annotated.** `src/farmbench/runner/results.ts#buildLeaderboard:1061-1063` sets `smallSample:true` and `minimumRankedSamples: MIN_RANKED_ATTEMPTS` when `isSmallRankedSample(runs.length)` is true, then still returns a fully valid `Leaderboard` via `validateLeaderboard:1092`. Probe with 2 records: `smallSample:true`, `minimum:5`, `entryCount:1`; with 5 records: `smallSample` absent. So the annotation is real and observable, but it does not block board construction.

**CLI behavior [S].** `src/farmbench/cli/commands/leaderboard.ts#warnSmallBoard:18-42` computes the smallest entry `runCount` and, if below `MIN_RANKED_ATTEMPTS`, calls `reportError(...)` with a message naming V10. But `runLeaderboard:64-67` then calls `writeLeaderboard(...)`, prints the board, and returns `0`. The warning is emitted to stderr and the command reports success. `lat.md/scoring.md:49` describes this as disclosure, not suppression — yet the prompt's publication lens asks whether a strong claim can be published from a small sample, and the answer through this surface is yes.

**What works [S].** The `validity publish --board <file>` path does enforce it: `src/farmbench/validity/publish-gate.ts#evidenceFromInput:67-76` adds `v10:{rankedAttemptCount}` from the board, and `src/farmbench/cli.ts:214-225` returns exit 2 on a refused publish.

**Fix.** Make `warnSmallBoard` blocking: return a nonzero exit from `runLeaderboard` when the minimum is below 5, or route `leaderboard` through `evaluatePublicationGate` with `--board` before `writeLeaderboard`.
