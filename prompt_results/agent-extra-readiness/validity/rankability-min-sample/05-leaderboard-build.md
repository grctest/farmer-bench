# Stage 5 — Leaderboard build

Trace building the leaderboard; does it consume only rankable outcomes?

**What works [S/R].** `src/farmbench/season/reports.ts#buildSeasonLeaderboard:109-130` filters through `isRankable` by default and delegates to `src/farmbench/runner/results.ts#buildLeaderboard:965-1098`, which validates records with `validateRunResultRecord` (`:975`), rejects duplicates (`:998-1000`), computes medians from a single shared helper (`:1020-1022`, `medianTerminalNavCents` re-exported at `:936`), and validates the finished board with `validateLeaderboard` (`:1092`). Basis defaults to `forced` (`reports.ts:128`) so completed and bankrupt attempts share a mark. Runtime probe: a clean 2-record board produced one entry with correct rank/median and `smallSample:true`.

**What is broken [S].** `buildLeaderboard`'s `allowExcluded` option (`:968`, `:976-983`) is a published escape hatch used unconditionally by `buildSeasonReport:171-173` for `allAttemptsLeaderboard`. Also, `exportLeaderboard:1213-1215` filters persisted records through `isRankable`, but it does not check the season's sealing status — unlike `runLeaderboard` in the CLI, which calls `readSeasonManifest(..., {allowUnsealed:false})` (`src/farmbench/cli/commands/leaderboard.ts:57-62`). The fallback path in `runLeaderboard:71-73` can therefore publish a board from unsealed persisted results.

**Fix.** Make `allowExcluded` require a validated audit context; make `exportLeaderboard` accept the same sealed-manifest precondition as the CLI path.
