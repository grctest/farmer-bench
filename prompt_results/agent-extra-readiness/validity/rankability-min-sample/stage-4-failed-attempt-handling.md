# Stage 4 — Failed-attempt handling

Trace replacing a harness-failed attempt; does it become rankable or stay excluded?

## Trace

- `requiresSameSeedReplacement` is true only for `harness_error` (`src/farmbench/runner/rankability.ts:93-97`).
- `replaceHarnessFailedAttempt` requires the failed attempt to be archived, marks it `replacedByRunId`, and appends a `declared` replacement on the same seed/model (`src/farmbench/season/manager.ts:276-334`).
- `assertSeasonCloseable` requires the replacement to be started or finished and same-seed before close (`manager.ts:400-418`).
- The original failed attempt keeps its failure class and stays excluded; the replacement is a new attempt.

## Defect

`replaceHarnessFailedAttempt` has no in-repo live caller: only `tests/unit/season/manager.test.ts` and the public `ops-season` barrel (`src/farmbench/public/ops-season.ts:47`). No CLI or orchestration path invokes it, so the replacement workflow is manual/public-API only (RANK-02). This is a documented-helper-without-a-live-caller per the brief.

## Gate

Reachable via public API; not executed by the season loop.
Evidence class: source-verified.
