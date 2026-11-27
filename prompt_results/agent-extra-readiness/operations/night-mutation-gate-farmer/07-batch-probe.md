# 7. Batch probe

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/runner/dispatcher.ts:1606-1697` — `invokeBatch` iterates calls through `invokeToolInternal`, each re-entering `invokeToolCore`.
- `dispatcher.ts:1635-1667` — snapshot/rollback on first failure; `MAX_TOOL_CALLS_PER_ROUND = 12`.

## What works

- Each atomic call is gated independently; a failing batch leaves no partial mutation.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

