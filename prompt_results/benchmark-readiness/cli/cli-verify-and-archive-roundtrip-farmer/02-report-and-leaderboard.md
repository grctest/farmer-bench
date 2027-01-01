# 2. Report and leaderboard

## Contract
`runReport` rebuilds from the stored score (no re-run); `runLeaderboard` requires a sealed manifest and warns on a small board (`lat.md/cli-commands.md#Leaderboard and reports`).

## Evidence
- Code: `src/farmbench/cli/commands/report.ts#runReport` opens read-only via `withSingleRun`, reads `store.readRunScore(runId)` and calls `rebuildReportFromStoredScore`; no engine execution.
- Code: `src/farmbench/cli/commands/leaderboard.ts#runLeaderboard` calls `readSeasonManifest(settings.dataDir, seasonId, { allowUnsealed: false })`, then `buildSeasonLeaderboard(manifest.attempts, publication ? { publication: true } : {})`; `warnSmallBoard` reports an entry below `MIN_RANKED_ATTEMPTS` and only writes a small board with `--allow-small-sample`.
- Command: `report /tmp/fb-cli/run` → exit 0, JSON report with `outcome: completed`, `profitCents`, `terminalNavCents`, full terminal breakdown.
- Leaderboard not exercised on a real sealed season directory (needs a season manifest); reader and builder were exercised in the season-close report.

## What works
- Report is a pure read of the stored score.
- Leaderboard reads a sealed manifest and refuses small boards unless overridden.

## Gaps
- `runLeaderboard` writes `leaderboard.json` into the data directory (a write side effect of an otherwise read command); documented as writing the board.
- A missing season manifest falls back to `exportLeaderboard` (legacy export), which can read unsealed results; documented fallback.

## Fix
- None required.

