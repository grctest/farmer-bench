# Stage 3 - Batch execute

`src/farmbench/runner/dispatcher.ts#invokeBatch` (`dispatcher.ts:1675`).

## Live callers

- `src/farmbench/providers/session.ts:1033` - the provider round loop (`await invokeBatch(session, canonicalCalls)`).
- `src/farmbench/runner/play.ts:226` - human play (`submitPlayCalls`).
- `src/farmbench/season/human-baseline.ts:225` - scripted baseline.
- `src/farmbench/public/ops-runner.ts` re-exports it (public surface).
- Tests: `src/_elysia/app/tests/autoplay.test.ts`, `tests/unit/runner/invoke-batch-rollback.test.ts`.

So the path is live on the only agent-facing entry (`providers/session.ts`), not a dead helper.

## Ordering and guards (verified)

1. Batch-size guard `MAX_TOOL_CALLS_PER_ROUND = 12` (`limits.ts:13`, `dispatcher.ts:1679`).
2. `end_phase`/`end_day` must be last (`PHASE_ADVANCEMENT_NOT_FINAL`, `:1689`).
3. Certification exams must be alone (`isolatedCallRequired`, `:1704`).
4. Snapshot (`:1718`), then each call runs through `invokeToolInternal(session, call.name, call.args, call.callId, false)` in array order (`:1728-1735`). `countRound=false` means the batch owns round charging, not each step.
5. Steps hit the same core as single calls (`invokeToolCore`, `:1008`), including idempotency short-circuit (`:964-968`) and transcript recording (`:987`).

## What works

- The batch is transactional at the dispatcher level: the snapshot is taken once, before any step.
- Pre-cached calls are detected from the snapshot (`preCached`, `:1721`) so a replay of already-answered calls cannot be rolled back into a different answer.
- Empty / all-cached batches do not charge a round (`hasUncachedCall`, `:1726`, `:1762`).

## What is broken or risky

- The batch result array is shorter than the input when a mid-batch failure breaks the loop (`results.map`, `:1776`): later calls return no envelope. Callers handle it (`summarizeBatchResults` prints `no result`, `providers/session.ts:388`; play prints `missing`, `play.ts:231`), but the agent sees no explicit "skipped" entry. Cosmetic, not a correctness break.
- A step that raises a harness fault writes `session.harnessErrors` (`pushHarnessError`, `:999`) which the snapshot does not capture - finding F1.
