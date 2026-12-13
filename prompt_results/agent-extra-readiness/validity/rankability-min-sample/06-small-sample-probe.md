# Stage 6 - Small-sample probe

Publish with fewer than five ranked runs; is the result blocked or only annotated smallSample?

## Static probe

| Path | Behaviour |
|---|---|
| `buildLeaderboard(records)` (default) | Returns the board with `smallSample: true` (`src/farmbench/runner/results.ts:1192-1196`). **Annotated only.** |
| `buildLeaderboard(records, {publication:true})` | Throws `Cannot publish a leaderboard with fewer than 5 ranked attempts per model` (`:1136-1143`). **Blocked.** |
| `exportLeaderboard` | Calls `buildLeaderboard(records)` with no options and **writes** `leaderboard.json` (`:1352-1353`). **Persists a weak board.** |
| `farmbench leaderboard <season>` (manifest branch) | Builds, checks, then writes; exit 2 on <5 (`src/farmbench/cli/commands/leaderboard.ts:57-68`). **Blocked before write.** |
| `farmbench leaderboard <season>` (fallback branch) | `exportLeaderboard` writes first, then `warnSmallBoard` returns 2 (`:73-77`). **Written, then reported as failure.** |
| `farmbench season ...` | `publication: true` unless `--allow-small-sample` (`src/farmbench/season/cli.ts:287,767,900`). **Blocked by default.** |
| `farmbench publish <evidence> --board <board.json>` | V10 compares the board's minimum `runCount` with 5 (`src/farmbench/validity/gates.ts:570-581`; `src/farmbench/validity/publish-gate.ts:171-187`). **Blocked under 5.** |
| `farmbench publish` with no board | V10 injected with 0 (`publish-gate.ts:149-161`). **Blocked.** |

## What works

Every documented publication command blocks a sub-five board, and V10 is always present on the `farmbench publish` path.

## What is broken or missing for an agent

1. The low-level builder and `exportLeaderboard` annotate/persist instead of blocking.
2. The CLI fallback persists the board before returning 2.
3. V10 trusts the supplied board's `runCount`; a board built with `includeExcluded` counts non-rankable runs toward the minimum (`readRankedAttemptCount`, `publish-gate.ts:171-187`).
4. V10 is not in `MANDATORY_GATE_IDS` (`gates.ts:287-298`), so the scripts path can omit it.

## How to fix

- Flip the default and fix the write order.
- Have V10 recompute rankable counts from the board rows (each entry has `runs[]` with outcomes) instead of trusting `runCount`.
- Add V10 to the mandatory set when a board is supplied.

## Evidence class

Source-verified static probe. Runtime not re-probed.
