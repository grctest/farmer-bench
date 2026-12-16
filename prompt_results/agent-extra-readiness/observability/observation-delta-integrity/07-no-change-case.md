# Stage 7 - No-change case

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- An unchanged observation yields a delta with no `workOrderCountDelta`, no
  `noticeCountDelta`, no `financeDelta` and no `changes` - only the header
  (`yearIndex`, `day`, `phase`, `date`, `fromTick`, `toTick`)
  (observe.ts:4778-4805). The header is not "a delta": it states that nothing
  changed and pins the interval.
- A new day yields the full `Observation` (observe.ts:4726-4732), so the agent
  gets a complete view at least once per day.
- `recordChanges` returns `undefined` for equal lists (observe-alerts.ts:2851-2853)
  and `optionalChanges` spreads nothing in that case (2826-2832).

## What is broken or missing

- The header alone is indistinguishable from "delta with all sections omitted because they were unchanged" versus "delta could not compute a section" - there are no explicit `unchanged` fields, though in practice the omission is the contract.
- `noticesDropped` is copied from the current view even when nothing else changed (observe.ts:4793-4795), so a no-op delta can still carry a non-delta field and read as a change.

## Fix

- Always include `noticesDropped` only as `noticesDroppedDelta`, or mark it `current` rather than a delta; add an explicit `unchanged: true` when no delta fields are set.
