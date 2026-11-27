# 4. Rasterization — recomputed worked prefix

**Verdict: PASS (runtime-probed)**

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:835-869` — `rasterizeOrderCoverage` rebuilds the mask from total zone progress each advance.
- `work-orders.ts:998-1040` — `advanceWorkOrder` derives `doneRuns` from the mask; acres-exact `doneAcres` remains authoritative.
- Runtime-probe: 100-acre `cellM=5` six-zone order produced 16,384 cells; 90% progress produced 90 acres with 1 merged run.

## What works

- The mask is a deterministic function of progress and is recomputed, not appended; committed cells are not double-counted.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

