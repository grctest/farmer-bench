# Stage 3 — Machine hold

## Question

Does `MACHINE_HOLD_DAYS` key and elapse continuously for a paused order that spans day 365, releasing the machine when the 5-day hold expires?

## Intended contract (docs)

`lat.md/scheduler.md#Carry-over and resume` (line 41): "`MACHINE_HOLD_DAYS` and `AUTO_CANCEL_PAUSED_DAYS` bound retention." `carry-over.ts:16-17` describes the hold as "Days a machine stays committed to a paused order before it goes stale." `:164-183` defines `isStale` → `releaseStaleMachine` (drop the binding once the hold expires), and `:193-206` defines `reassignStaleMachine` as the way back to a free machine. `scheduler/index.ts:768-790` calls those helpers during dispatch.

## What works

- Within one crop year the hold works. Helper probe at day 365 for an order paused at day 358: `pausedDays=7`, `isStale=true` — above the 5-day cap. The end-to-end probe also shows the real release happening on the year-0 side: an order paused at `0:350` had `machineId: 'row_crop_tractor_150'` at setup and `machineId: null`, `stale: true` at `1:27`, because nights on days 356–365 accumulated 6–15 crop-year days before the wrap.
- `reassignStaleMachine` has a live dispatcher caller at `scheduler/index.ts:787`, so the stale-machine recovery path is wired, not orphaned.

## What is broken or missing for an AI agent

- `isStale` delegates to `pausedDays`, so it inherits the crop-year reset. The machine-hold probe paused an order at `0:363` with `utility_tractor_75` bound, slept 9 days to `1:7`, and observed: `trueElapsedDays: 9`, `machineId: 'utility_tractor_75'` (still held), `stale: false`, `pausedDaysHelper: 0`, `isStaleHelper: false`, `releaseStaleMachineWouldRelease: false`, `rawCropYearSubtraction: -356`. The documented 5-day bound is violated precisely on the cross-year case it exists to cover.
- The same reset disables `reassignStaleMachine` (`carry-over.ts:204` calls `isStale(order, currentDay)`), so a genuinely stale, machine-less pause created just before the boundary cannot reclaim a free machine after it — the recovery seam goes dead at the worst moment.
- `nightlyOperatorRelease` (`carry-over.ts:214-220`) is day-independent and does survive the boundary; it is not the problem here.
- The agent cannot observe the failure: `WorkOrderObservation` (`observe.ts:273-293`) exposes `machineId` and `stale` is not even published, so the farmer sees a bound machine with no indication that the hold should have expired.

## Fix

1. Change `isStale(order, currentDay)` to derive its age from `(currentYearIndex - order.pausedYearIndex) * 365 + currentDay - order.pausedDay`, or call the absolute-day `pausedDays` from stage 2; update both `releaseStaleMachine` and `reassignStaleMachine` to take the full clock.
2. Update `scheduler/index.ts:772` and `:787` (reassign) and `:1047` (nightly release) to pass the absolute day, so the cross-year hold releases and can be reclaimed.
3. Add `stale` and `machineHoldDaysRemaining` to the work-order view so an agent can see the hold elapsing.

## Evidence citations

`carry-over.ts:16-17,164-206,214-220`; `scheduler/index.ts:768-790,1046-1050`; probes `machine-hold.ts` (`trueElapsedDays: 9`, machine still bound, `releaseStaleMachineWouldRelease: false`) and `e2e.ts` (`machineId null` only because release happened pre-boundary).
