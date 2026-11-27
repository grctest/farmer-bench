# Stage 5 — Run cap

## Question

Pushing encoded runs past `WORK_ORDER_MASK_RUN_CAP` (512): does `onNote` receive `WORK_ORDER_MASK_FALLBACK_NOTE`, and does progress fall back to permille bands while acres-exact math is unchanged?

## Intended contract (docs)

`lat.md/scheduler.md#Coverage encoding and zone commits:23` — "Masks are run-length encoded up to `WORK_ORDER_MASK_RUN_CAP`, beyond which legacy permille bands are used with a logged fallback. Progress is acres-exact (`progressPct = doneAcres / acres * 100`)."

## What works

- Constants are as documented: `WORK_ORDER_MASK_RUN_CAP = 512`, `WORK_ORDER_MASK_FALLBACK_NOTE = '[work-orders] mask cap exceeded; falling back to permille bands'` (work-orders.ts:624,628-629); probe header confirms both.
- The branch is correct when exercised. `advanceWorkOrder:878-884` checks `encoded.length > WORK_ORDER_MASK_RUN_CAP`, calls `noteMaskFallback:636-642`, and replaces `doneRuns` with `permilleBandsForProgress:766-778`. Probe `E_RUNCAP` drove a crafted 100-zone staircase that produced `2574` runs (`over512=true`) and observed exactly one note: `[work-orders] mask cap exceeded; falling back to permille bands: RUNCAP (2574 runs over cap)`.
- Fallback is genuinely permille: `doneRuns` became 100 runs with the first `{r0:0,r1:1,c0:0,c1:100}` and `permilleBands=100` (probe). Acres-exact progress is unchanged: `progressPct=74.990` before and after the advance.
- `assertCoverageInvariants` is still applied to the fallback state at `work-orders.ts:910`, so both paths share the run-validation gate.

## What is broken or missing for an AI agent

- **The note never reaches production.** Both `advanceWorkOrder` callers omit the `onNote` argument: `index.ts:438` (scheduler tick) and `registry/scheduler.ts:604` (`verify_field` tool). Only unit tests supply a sink (work-orders.ts:627 comment). Probe `E_RUNCAP` only sees the note because the probe supplies its own sink; `H_TOOLS` finds no coverage tool and `I_OBS` no fallback field (F2).
- Reaching >512 runs in normal play is hard but possible: a field split into many zones with alternating progress fragments the mask (the probe needed 100 zones; `FIELD_ZONES_MAX=6` bounds generated management zones, so this mainly arises from crafted/across-zone inputs). The cap remains a real risk control, but the agent gets no evidence it fired.
- The constants and `permilleBandsForProgress` are not exported on the public API (F8).

## Fix

Thread an `onNote` callback through `createSchedulerSystem`/`runScheduler` (`index.ts:438`) and the tool (`registry/scheduler.ts:604`) that records a bounded notice naming the order and reason string; expose it in `buildObservation` (F5). Export the cap constants (F8). Add a regression test that a real `--seed 1` season crossing 512 runs emits the notice through the dispatcher. Full detail in findings F2.

## Evidence citations

`lat.md/scheduler.md#Coverage encoding and zone commits:23`; `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_RUN_CAP:624`, `#WORK_ORDER_MASK_FALLBACK_NOTE:628-629`, `#noteMaskFallback:636-642`, `#advanceWorkOrder:878-884`, `#permilleBandsForProgress:766-778`; callers `index.ts:438`, `tools/registry/scheduler.ts:604`; probes `E_RUNCAP`, `H_TOOLS`, `I_OBS`. Findings F2, F8.
