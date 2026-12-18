# Stage 7 - No-change case

**Question:** does an unchanged observation yield no deltas, and a new day yield
the full view?

## Contract (what the docs promise)

- `src/farmbench/engine/observe.ts#observationDelta` doc: "Returns the full
  observation for a new day, otherwise only changed records."
- `lat.md/runner-internals.md#Observation and result caching`: delta returns
  "only changes for that session".

## Implementation

For `previous` and `current` with the same content:

- `financeDelta` is `{}` because every comparison is equal, so it is omitted
  (`Object.keys(financeDelta).length === 0`, observe.ts 4810);
- `changes` is `{}` because every `optionalChanges` call returns `undefined`
  (`observe-alerts.ts` 2826-2855), so it is omitted (4811);
- `workOrderCountDelta` is omitted (4796-4800);
- `noticeCountDelta` is omitted when zero (4801);
- `noticesDropped` is still copied from the current observation whenever it is
  defined (4802-4804), and `noticesDroppedDelta` is emitted as `0` when either
  side had a dropped count (4805-4809);
- the header (`yearIndex`, `day`, `phase`, `date`, `fromTick`, `toTick`) is
  always present (4789-4795).

For a new day (`previous.day/yearIndex` differ, or `previous === null`), the
function returns `current` unchanged (4727-4733) - the full view.

## What works

- Unchanged content produces no `changes`, no count deltas and no finance
  delta. `tests/unit/tools/leakage.test.ts` (240) pins
  `observationDelta(current, current)` has no `changes`.
- A new day (or the first call) returns the complete full observation by
  reference, not a merged/partial view.
- The check is on `yearIndex` and `day`, so a year rollover at the same day
  number still counts as a new day.

## What is broken or missing

1. **The "no-change" delta is not empty and contains an absolute value.**
   `noticesDropped` is copied from the current observation (4802-4804) even
   though it is not a delta. An agent reading the payload can mistake it for
   "N notices dropped since the last view". The field name gives no hint that it
   is absolute while its sibling is `noticesDroppedDelta`.
2. **`noticesDroppedDelta: 0` is emitted selectively.** When neither side has
   drops and `noticeCountDelta` is non-zero the code emits
   `noticesDroppedDelta: 0` (4805-4809), while zero deltas for work orders and
   notices are omitted. Inconsistent omission rules force the consumer to know
   each field's convention.
3. **A phase advance with no other state change is not a no-change case.** If
   the clock tick moved (e.g., an `end_phase` that changed nothing else), the
   observation's clock-derived fields change:
   `workOrders[].fairness.waitTicks` is `currentTick - createdTick`
   (`src/farmbench/engine/scheduler/work-orders.ts#queueWaitTicks`, 1691-1699;
   projected at observe-views.ts 4834-4842), so every queued order appears in
   `changes.workOrders.changed`. The delta reports "changes" that are only the
   passing of time.
4. **Unchanged fields outside the eight covered families are always
   "unchanged".** The no-change guarantee only applies to the compared subset;
   a change in inventory, machinery, markets, rounds, transcript, `yesterday`
   etc. is invisible, so a "no-change" delta does not mean the observation did
   not change.
5. **The no-change path still updates the baseline**, which is correct for
   content, but a failed call also updates it (stage 1), so "no change" can be
   computed against an error payload that has no year/day.

## Fixes

- Remove `noticesDropped` from the delta (keep only the delta) or rename it
  `noticesDroppedTotal`.
- Apply one rule: omit all zero deltas, or emit all of them; document it on
  `ObservationDelta`.
- Exclude clock-derived fields (wait ticks, `longestWaiting`, countdowns) from
  the `changed` comparison, or report them in a separate `clockAdvanced` block.
- Declare the compared families on the type so "no changes" is scoped.

## Evidence

Source-verified: `src/farmbench/engine/observe.ts#observationDelta`,
`src/farmbench/engine/observe-alerts.ts#optionalChanges`,
`src/farmbench/engine/scheduler/work-orders.ts#queueWaitTicks`,
`src/farmbench/engine/observe-views.ts` (fairness projection).
Test-pinned: `tests/unit/tools/leakage.test.ts` (240),
`tests/unit/engine/wave5-alert-fan-in-notice-delta.test.ts` (98-115).
Runtime-probed: none.
