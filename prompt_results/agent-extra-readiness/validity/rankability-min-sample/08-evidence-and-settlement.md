# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that ranking rules are enforced, or is the annotation advisory?

## What works

- Ranking exclusion is applied by live code paths: `buildSeasonLeaderboard` filters (`src/farmbench/season/reports.ts:252-257`), `exportLeaderboard` filters (`src/farmbench/runner/results.ts:1346-1348`), and V2 checks the exclusion policy (`src/farmbench/validity/gates.ts:746-786`).
- The five-run minimum blocks the season CLI and the publish CLI, and produces an exit-2 warning from the leaderboard command.
- A fixed-seed scripted year persists a scored run archive (`src/farmbench/cli/commands/run.ts:92-153`), which can feed the leaderboard path.

## What is broken or missing for an agent

1. **No settlement at the low-level seam.** `buildLeaderboard`/`exportLeaderboard` produce annotated or persisted small boards; the enforcement lives in the CLI wrappers, not the data layer.
2. **The harness-failure replacement workflow is unreachable** (`replaceHarnessFailedAttempt` has no live caller; season close requires a non-declared replacement) - a fixed-seed year with a harness error cannot be settled through the CLI.
3. **The allowlist is mutable at runtime** (`RANKABLE_OUTCOMES`), so enforcement is a convention, not a guarantee.
4. Runtime not re-probed: no claim is made about actual ranked counts for a 365-day season.

## How to fix

- Move the minimum-sample check into `buildLeaderboard` by default (and into `exportLeaderboard`), keeping an explicit diagnostic opt-out.
- Wire the replacement workflow into the season CLI/orchestrator.
- Freeze the outcome allowlist.

## Evidence class

Source-verified. Runtime not re-probed.
