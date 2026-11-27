# 8. Evidence that the lifecycle is live

**Verdict: PARTIAL**

## Evidence

- Engine transition helpers have live callers in `tools/registry/scheduler.ts` and `engine/scheduler/index.ts` (`lat.md/scheduler.md#Scheduling loop`).
- No seed-1 runtime lifecycle trace captured (WO-04).

## What works

- The lifecycle is not cosmetic; it is reached by public tools and scheduler ticks.

## What is broken or missing for an AI agent

- Misclassification on illegal calls remains (WO-01).

## Fix

- Apply WO-01 and WO-04.

