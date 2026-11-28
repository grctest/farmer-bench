# 6. Cell cap — 100,000 cells → permille with note

**Verdict: PASS (source-verified).**

## Contract / docs

`lat.md/scheduler.md#Coverage and zones` — `coverageGridForOrder` returns null once cells exceed `WORK_ORDER_MASK_CELL_CAP = 100,000` (or columns exceed `MAX_COVERAGE_COLS`), forcing the permille fast path.

## Evidence

- **source-verified** — `src/farmbench/engine/scheduler/work-orders.ts:762,766,792-803` enforces both caps; `advanceWorkOrder:1036-1038` calls `noteMaskFallback(order.id, 'N cells over cap', onNote)`.
- **source-verified** — `src/farmbench/engine/scheduler/index.ts:951-966` routes the note into live `effects` as code `WORK_ORDER_MASK_FALLBACK`.

## What works

The cell cap is enforced at grid synthesis and logged through the scheduler; progress stays acres-exact on the permille path.

## What is broken / missing

No cell-cap defect. The note is not projected into the compact observation (SR-02).

## Fix

See SR-02 in `findings-and-fixes.md` for agent observability of the cap reason.
