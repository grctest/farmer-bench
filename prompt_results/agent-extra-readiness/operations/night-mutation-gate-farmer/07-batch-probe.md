# 7. Batch probe

**Verdict: PASS (source-verified; stale premise resolved).**

## Contract / docs

`lat.md/tools.md#Dispatcher sessions` — `invokeBatch` runs multi-call rounds transactionally with rollback; `lat.md/runner-internals.md#Session snapshots and perturbation` — each atomic call re-enters guards.

## Evidence

- **source-verified** — `src/farmbench/runner/dispatcher.ts:1666-1670` `invokeBatch` calls `invokeToolInternal(session, call.name, call.args, ...)` for every call; `invokeToolInternal` calls `invokeToolCore`, where the Night gate lives. Failure rolls back via `restoreSessionMutable` and the transcript is restored with the batch.
- **source-verified** — `MAX_TOOL_CALLS_PER_ROUND = 12` and `end_phase`/`end_day` must be last (`dispatcher.ts:1641-1655`).

## What works

A batch cannot inherit a one-time allow decision: each atomic call re-enters all guards, and the first refused mutation rolls the whole batch back.

## What is broken / missing

The prompt's suspicion that a batch can slip a mutation past the gate is stale (NG-03 resolved). No code defect.

## Fix

No code change; keep a Night-batch regression test.
