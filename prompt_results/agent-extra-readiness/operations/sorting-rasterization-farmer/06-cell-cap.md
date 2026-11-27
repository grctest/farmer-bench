# 6. Cell cap — 100,000 cells → permille with note

**Verdict: PASS (runtime-probed)**

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:792-805, 1031-1040` — grid null above cap; note when computed cells exceed cap.
- Runtime-probe: 100-acre `cellM=1` order produced ~404,686 cells, `coverageGridForOrder` returned `null`, and `onNote` received `[work-orders] mask cap exceeded; falling back to permille bands: WO-PROBE (404686 cells over cap)`.
- Runtime-probe: the same 100 acres at `cellM=10` produced 4,096 cells and no note.

## What works

- The cell cap is live and emits the documented note; resolution alone does not trigger it when total cells stay under the cap.

## What is broken or missing for an AI agent

- `cellM=1` can trigger the fallback for large acreages, so "cellM=1 alone does not trigger fallback" needs an area qualifier.

## Fix

- Document the area dependence and apply SR-02 for agent visibility.

