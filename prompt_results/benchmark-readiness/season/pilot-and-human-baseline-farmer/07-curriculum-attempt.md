# 7. Curriculum attempt

## Contract
`runCurriculumAttempt` grades objective predicates, requires zero failed calls to pass, and does not leak into scoring (`lat.md/season-workflows.md#Pilots and human baselines`).

## Evidence
- Code: `src/farmbench/season/human-baseline.ts#runCurriculumAttempt` creates a run (`createRun`), invokes calls via `invokeBatch`, evaluates each objective predicate over the session/calls/results, and sets `passed = failedCalls === 0 && metCount === objectives.length`.
- Code: `terminalNavCents` is computed for reporting only; nothing writes back to scoring or the season board.
- Probe: `curriculum.grade: {"passed":true,"scorePct":100,"failedCalls":0}` for `get_observation` on `read-the-farm`.

## What works
- Objective predicates, zero-failure pass gate and isolation from scoring are live.

## Gaps
- A scenario with zero objectives would score 100 and pass with no calls; all four shipped scenarios have objectives, so not currently reachable.
- `createRun` inside `runCurriculumAttempt` creates a full realism farm per attempt; expensive for bulk runs.

## Fix
- None required; optionally reject an empty objective list.

