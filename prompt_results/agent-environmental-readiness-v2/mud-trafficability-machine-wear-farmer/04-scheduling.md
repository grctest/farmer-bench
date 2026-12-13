# Stage 4 - Scheduling

Question: does the scheduler refuse or reschedule blocked work, not just warn?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **Dispatch is gated.** `workWindowGateForDispatch` resolves the field's cached `trafficable` (or the order's override) and refuses with the work-window code when closed (`src/farmbench/engine/scheduler/index.ts:626-632`).
- **Paused orders carry a reason and a resume condition.** A closed window pauses the order with `pausedReason`, `pausedDay`/`pausedYearIndex` and `resumeAfterTick` (`scheduler/index.ts:634-645`), and auto-resume re-checks the window (`:2394-2410`).
- **The repair-resume path refuses a non-trafficable field** (`src/farmbench/engine/machinery-system.ts:1114-1117`).
- **A forced order can proceed** with `trafficOverride`, and the machinery pass prices forced work with extra wear and fuel (`src/farmbench/engine/machinery.ts:190-201`; `machinery-system.ts:370-378`).

## What is broken or missing

1. **The scheduler reads the cache one tick late.** `field.trafficable` is written by the agronomy system (`src/farmbench/engine/agronomy.ts:1534`), which runs after the scheduler in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:33-50`). A field that became saturated since the previous tick can be worked once more; the same field is refused by order creation in the same phase (MT-01).
2. **Saturated ground is never paused by the wear pass**, so even if dispatch passes, the order is taxed rather than stopped (MT-02).
3. **Costs are posted before the wear pass can pause.** The scheduler advances the order and posts fuel/wear for the tick; the machinery pass can then pause on live frozen soil, so the tick pays for work whose wear was refused (MT-04).
4. **The cached boolean ignores flood/tile-reopen context in the scheduler** - the agronomy verdict includes flood state and tile reopening (`agronomy.ts:1425-1445`), the scheduler consumes only the boolean.

## Fixes

- Resolve trafficability once per tick before the scheduler (move the soil settlement earlier) or call the shared live-soil helper from the scheduler.
- Pause on any non-trafficable reason, not only frozen.
- Compute the tick's wear/weather context once and use it for both condition and cash posting; skip the posting for orders that will be paused.
