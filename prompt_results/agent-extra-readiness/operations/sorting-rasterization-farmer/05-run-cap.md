# 5. Run cap — 512 runs → permille fallback

**Verdict: FAIL (runtime-probed).**

## Contract / docs

`lat.md/scheduler.md#Coverage encoding and zone commits` — masks are run-length encoded up to `WORK_ORDER_MASK_RUN_CAP = 512`, beyond which permille bands are used with a logged fallback.

## Evidence

- **source-verified** — `src/farmbench/engine/scheduler/work-orders.ts:764,768-769` publishes the run cap and stable fallback note; `advanceWorkOrder:1025-1026` calls `noteMaskFallback(order.id, 'N runs over cap', onNote)`.
- **runtime-probed** — 12 uniform-progress zones on a 128×128 grid → **12** encoded runs (far below 512). A pathological alternating per-column progress pattern (128 single-column zones at 95%/5%) → **7,297** runs, crossing the cap; the cap mechanism is real but not exercised by realistic uniform zone progress. Cell geometry stays under the 100,000-cell cap in both cases, so the run-cap fallback is effectively unreachable in normal play (SR-01, High).

## What works

`encodeMaskRuns` merges row spans, and the cap check plus `onNote` fallback exist and function when the cap is crossed.

## What is broken / missing

Documented "512 runs → permille" behavior is dead for realistic uniform zone progress; only the cell-cap fallback is normally observed. Progress math remains acres-exact, so this is a contract/observability defect, not a physics error.

## Fix

Lower the run cap to a value reachable below the cell cap under uniform progress (e.g. 64), or change encoding to avoid row-span merging; add a deterministic regression probe that crosses the run cap under realistic progress and asserts `WORK_ORDER_MASK_FALLBACK_NOTE`.
