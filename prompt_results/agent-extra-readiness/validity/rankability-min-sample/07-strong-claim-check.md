# Stage 7 - Strong-claim check

Try to present a small sample as a strong result; does any gate stop it?

## What stops it

- `farmbench publish` -> V10 (`src/farmbench/validity/gates.ts#evaluateRankedSample`, `:570-581`) fails a board under five ranked attempts, and `evaluatePublicationGate` includes all gate results in `publishable` (`src/farmbench/validity/publish-gate.ts:66-80`).
- `farmbench season` -> `publication: true` by default (`src/farmbench/season/cli.ts:287`).
- `farmbench leaderboard` -> exit 2 under five (`src/farmbench/cli/commands/leaderboard.ts:39-52,60-67`).
- The strict profile would require V10 explicitly (`STRICT_RELEASE_GATE_IDS`, `gates.ts:301-315`), but it has no live caller (see the publication-gate audit).

## What does not stop it

- The board JSON itself: `smallSample: true` is only an annotation (`src/farmbench/runner/results.ts:1192-1196`), and the CLI fallback writes it before failing (`leaderboard.ts:73-77`).
- The dashboard leaderboard computes `smallSample: runs.length < MIN_RANKED_ATTEMPTS` for display (`src/_elysia/app/src/sessions/leaderboard.ts:123`) and does not block.
- A board passed to `--board` is trusted at face value for `runCount` (`publish-gate.ts:171-187`).

## What works

The main publication path (CLI publish with a board, season CLI) does stop a small sample from being presented as a ranked result.

## What is broken or missing for an agent

1. `RANKABLE_OUTCOMES` is a mutable exported `Set` (`src/farmbench/runner/rankability.ts:12`, exported via `ops-runner.ts:144-150`). Any in-process importer can add `provider_failure` and make failed runs rankable everywhere. The allowlist should be immutable.
2. A small-sample board persisted by `exportLeaderboard` can be consumed by another process as if it were ranked; the `smallSample` flag is advisory to readers.
3. V10 counts a board's claimed `runCount`, not the rankable rows, so a mixed board can present a small sample as sufficient.

## How to fix

- Freeze the allowlist (`ReadonlySet` or a private set behind `isRankable`).
- Make readers (dashboard, leaderboard command, publish gate) reject `smallSample` boards rather than display them.
- Recompute counts in V10.

## Evidence class

Source-verified. Runtime not re-probed.
