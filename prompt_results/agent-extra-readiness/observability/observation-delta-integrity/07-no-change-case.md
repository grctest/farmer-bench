# 07 — No-change case and new-day fallback

**Question:** does an unchanged observation yield no deltas, and a new day
yield the full view?

**Result: PASS.**

## Source trace

- `src/farmbench/engine/observe.ts#observationDelta` (6598-6608): when
  `previous === null`, or `previous.yearIndex !== current.yearIndex` or
  `previous.day !== current.day`, it returns `current` (the full
  `Observation`).
- For the same day, it builds `changes` only from non-empty record diffs and
  `financeDelta` only from non-zero field diffs; a fully unchanged view
  returns just the header (`yearIndex, day, phase, date, fromTick, toTick`).

## Probe — `probes/probe-07-no-change-case.seed1.ts`

Evidence class: `runtime-probed-seed1`. Seed 1.

| Step | Result |
|---|---|
| full → immediate `{mode:'delta'}` | header only; no `changes`, no `financeDelta` |
| `order_input` → `{mode:'delta'}` | `noticeCountDelta: 1`, `financeDelta: {cashCents: -324}`, `changes` present |
| second `{mode:'delta'}` with no mutation | header only; no `changes`, no `financeDelta` |
| `advance_one_day` → `{mode:'delta'}` | **full view** (`isFullView: true`, `noticeCount: 18`, `workOrderCount: 0`, `finance: {cashCents: 9859023, debtCents: 0, operatingLineCents: 5000000, navCents: 22057502}`) |

## What works

- Repeated delta reads without mutation are empty (idempotent header only).
- The baseline is refreshed on every read, so chained deltas do not
  double-count prior changes.
- Crossing a day boundary returns the full observation, so the agent gets a new
  baseline after a simulated-day transition instead of a misleading partial
  diff.

## What is broken or missing for an agent

- After `advance_one_day`, the work order `WO-001` is no longer in
  `workOrders` (`workOrderCount: 0`, down from 1). The full-day settlement
  cancels/reconciles proposed work orders; this is an operational surprise
  rather than a delta defect, and the observation still reports the new count.
- Note that a new day's full view is a large payload; if the agent expected
  delta mode to remain small across day boundaries it will not (by design per
  `observationDelta`).
