# Stage 4 - Retention probe

Question: try to replace a `provider_failure` attempt; does `assertReplacementOnlyForHarnessError` reject it?

## What works

`assertReplacementOnlyForHarnessError` (`src/farmbench/validity/retention.ts:74-102`) rejects a failed record whose `failureClass !== 'harness_error'`, rejects a non-failed source, rejects a non-matching replacement link, and rejects a source with no retained archive/transcript. It is reached through `assertReplacementChain` (`retention.ts:104-116`), which is called from `assertReplacementEvidence` in `src/farmbench/season/reports.ts` (see `writeSeasonReport`, `reports.ts:593-595`), which the season CLI invokes with `attempts` (`src/farmbench/season/cli.ts:313-315`). `replaceHarnessFailedAttempt` independently rejects non-harness attempts (`src/farmbench/season/manager.ts:286-292`) and is exported on the public season API (`src/farmbench/public/ops-season.ts:47`), with tests at `tests/unit/season/manager.test.ts:102`, `:138`.

## What is broken

The `sameSeed` argument is mis-supplied: `assertReplacementChain` passes `sameSeed: failed.seasonId === replacement.seasonId` (`retention.ts:109`) - season equality, not seed equality. The helper's message ("harness replacement must reuse the original seed") is therefore not what it checks. The separate report check (`reports.ts:672-674`) does compare `failed.seed !== replacement.seed`, so the end-to-end path is protected, but the retention helper is wrong on its own.

## Fix

Compare seeds in `assertReplacementChain` (add `seed` to `RetainedEvidenceRecord` or pass it in); keep the season-id check as a separate condition.

Runtime: not re-probed.
