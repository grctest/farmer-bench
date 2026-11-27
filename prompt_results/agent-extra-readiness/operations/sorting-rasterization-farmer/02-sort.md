# 2. Sort — deterministic comparator and enterprise interleaving

**Verdict: PASS (runtime-probed)**

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:1216-1278` — comparator and round-robin.
- Live callers: `engine/scheduler/index.ts:666, 1363, 1398, 1472`, `carry-over.ts:370`, `work-orders.ts:1407`.
- Runtime-probe: equal-priority due-day tie-break and priority-descending enterprise interleaving both behaved as coded.

## What works

- Sorting is deterministic and live in the scheduler pass.

## What is broken or missing for an AI agent

- Tie-break order differs from the prompt claim (SR-03).

## Fix

- Correct the premise; add a golden sort probe.

