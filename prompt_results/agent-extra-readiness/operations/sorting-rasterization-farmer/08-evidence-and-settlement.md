# 8. Evidence — caps in real work-order state

**Verdict: PARTIAL (runtime-probed).**

## Contract / docs

`lat.md/tools.md#Observations` — the agent should see coverage mode and cap-driven fallback; `lat.md/runner-internals.md#Turn transcripts` — bounded notes reach telemetry.

## Evidence

| Probe (bun, current source) | Result |
|---|---|
| 100-acre, `cellM=5`, 12 uniform zones | grid 128×128 / 16,384 cells; 12 encoded runs; no run-cap note |
| 128 single-column zones alternating 95%/5% | 7,297 encoded runs (>512); run cap reachable only pathologically |
| Live scheduler note route | `src/farmbench/engine/scheduler/index.ts:959-965` pushes `WORK_ORDER_MASK_FALLBACK` into `effects` |

- **source-verified** — `WorkOrderState.coverage.doneRuns` is exposed only via raw work-order rows (`tools/registry/observe.ts`) and a verification view (`tools/registry/scheduler.ts`); `src/farmbench/engine/observe.ts` does not project a coverage mode or fallback reason (SR-02, Medium).

## What works

Sorting, preemption, rasterization and both caps are live, deterministic and runtime-confirmed on current source.

## What is broken / missing

The 512-run fallback is effectively unreachable under realistic progress (SR-01), and the fallback note is only indirectly agent-visible (SR-02).

## Fix

Apply SR-01 and SR-02 fixes; add a bounded `coverageMode: 'cell-mask' | 'permille'` plus fallback reason to `WorkOrderObservation` and the notice stream.
