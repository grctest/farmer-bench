# 3. Preemption — release and rebind

**Verdict: PASS (runtime-probed)**

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:1327-1360` — lower-priority active order on the same machine becomes `queued` + `stale` with `machineId:null`.
- Live caller: `engine/scheduler/index.ts:1310`.
- Runtime-probe: `preemptedIds:["WO-LOW"]`, displaced order queued/stale/machine null.

## What works

- Preemption defers work without destroying it; `selectNextQueuedOrder` rebinds later.

## What is broken or missing for an AI agent

- Status is queued, not paused (SR-04).

## Fix

- Correct the premise.

