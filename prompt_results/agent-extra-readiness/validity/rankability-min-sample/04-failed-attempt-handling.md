# Stage 4 - Failed-attempt handling

## `replaceHarnessFailedAttempt` (manager.ts:280-338)

Guards (source-verified):

- the original attempt must be `status === 'failed'` **and**
  `failureClass === 'harness_error'` (288-295);
- it must have an `archivePath` (296-300);
- it must not already be replaced (301-303);
- the replacement run id must be new and unlinked (304-314).

The replacement row copies `seasonId`, `modelKey`, `seed`, `baseSeed`,
`seedIndex`, `runNumber` and sets `status: 'declared'`,
`replacementOfRunId: failedRunId` (317-333).

## Does a failed attempt become rankable?

The replacement starts `declared`, not rankable; it becomes rankable only after
it runs and produces a clean outcome. The failed original stays `failed` with
its failure class, so `isRankable` keeps excluding it.

## Callers

Only `src/farmbench/public/ops-season.ts:47` exports it. No internal non-test
caller exists (grep) other than `assertSeasonCloseable`, which merely *requires*
that a same-seed replacement exists - it does not create one. An operator must
invoke the public API.

## Gap

`assertSeasonCloseable` (see `lat.md/season-workflows.md#Cost and closure
reporting`) requires a started-or-finished same-seed replacement for a
harness_error, but the helper that creates it is not wired into the season CLI.
