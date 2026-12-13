# Stage 5 - Leaderboard build

Trace building the leaderboard; does it consume only rankable outcomes?

## Trace

`buildLeaderboard(records, options)` (`src/farmbench/runner/results.ts:1089-1240`):

1. Validates every record (`:1100`, `validateRunResultRecord`, `:455-...`).
2. Throws unless `allowExcluded: true` when any record is not rankable (`:1101-1108`).
3. Requires one season id and unique run ids per model (`:1109-1130`).
4. **Only when `options.publication === true`**, throws if any model group has fewer than five ranked attempts (`:1136-1143`).
5. Builds entries with `runCount`, `smallSample`/`minimumRankedSamples` annotation when small (`:1146-1215`), ranks by median terminal NAV (`:1216-1240`).

Callers: `buildSeasonLeaderboard` (passes `publication` only if asked, `src/farmbench/season/reports.ts:260-267`), `exportLeaderboard` (`results.ts:1352`, **no publication option**), season CLI (`src/farmbench/season/cli.ts:287`, publication true unless `--allow-small-sample`), dashboard (`src/_elysia/app/src/sessions/leaderboard.ts`, annotation only).

## What works

- Rankable-only is the default at the record level: excluded records throw rather than silently joining.
- `publication: true` is a hard block, not an annotation.
- Season CLI and `farmbench publish` (V10) block small samples by default.

## What is broken or missing for an agent

1. **The default is the unsafe one.** `buildLeaderboard` without `publication` returns a board with a small sample annotated, and `exportLeaderboard` writes it (`:1352-1353`). Both are exported from the public runner barrel (`src/farmbench/public/ops-runner.ts:159-163`), so a programmatic caller gets a persisted weak board by default.
2. **Write happens before the CLI size check.** `runLeaderboard`'s fallback branch calls `exportLeaderboard` (which writes) and only then calls `warnSmallBoard` and returns 2 (`src/farmbench/cli/commands/leaderboard.ts:73-77`).
3. The `allowExcluded` audit board can be built with `publication: true`? It would count excluded runs in `runs.length`; nothing prevents passing both.

## How to fix

- Default `publication` to true, or remove the annotation-only mode from the public API.
- In `runLeaderboard`, build the board, check the size, then write (add a `writeLeaderboard` call after the check instead of using `exportLeaderboard`).
- Reject `allowExcluded && publication`.

## Evidence class

Source-verified. Runtime not re-probed.
