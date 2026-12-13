# Stage 4 - Failed-attempt handling

Trace replacing a harness-failed attempt; does it become rankable or stay excluded?

## Trace

- `shouldExcludeFromRanking` excludes any record with a `failureClass` (`src/farmbench/runner/rankability.ts:73-75`), and `requiresSameSeedReplacement` is true only for `harness_error` (`:92-97`).
- `replaceHarnessFailedAttempt(attempts, failedRunId, replacementRunId)` (`src/farmbench/season/manager.ts:272-334`) requires the failed attempt to be `status: 'failed'` with `failureClass: 'harness_error'` and an archived transcript (`:283-296`), rejects double replacement and duplicate run ids (`:297-310`), marks the original `replacedByRunId` (`:311`), and appends a new attempt with the **same seed**, `baseSeed`, `seedIndex`, `runNumber`, `status: 'declared'` and `replacementOfRunId` (`:313-333`).
- `closeSeason` (`:380-430`) refuses to close if a harness failure's replacement is missing, belongs to another model, has a different seed, has the wrong `replacementOfRunId`, or is still `'declared'` (`:400-424`).
- V2 (`src/farmbench/validity/gates.ts:769-775`) fails a harness-error outcome unless `replacementSeedSame === true` or `replacementOfRunId` is present.

## What works

- The original failed attempt stays excluded from ranking (failure class), while the same-seed replacement can become rankable once it completes - the intended semantics.
- Close-time checks are strict and fail closed.

## What is broken or missing for an agent

1. **No live caller.** `replaceHarnessFailedAttempt` is exported (`src/farmbench/public/ops-season.ts:47`) and used only by tests (`tests/unit/season/manager.test.ts:102-138`); no season command, orchestration loop or CLI invokes it. `grep` of `src/`, `scripts/` and `tests/` finds no other reference.
2. **No executor for the declared replacement.** The replacement is created as `'declared'`, and `closeSeason` rejects a declared replacement. Without a caller that both declares and re-runs it, a harness error is a dead end for season close.
3. **No CLI surface.** `farmbench season --help` exposes no replace flag (`src/farmbench/season/cli.ts` flag table around `:767`).

## How to fix

- Add a season CLI subcommand (`season replace --failed <id> --replacement <id>`) that calls the helper and then executes the declared attempt through the existing attempt executor.
- Or have the orchestration retry loop invoke it automatically on a harness error.

## Evidence class

Source-verified. Runtime not re-probed.
