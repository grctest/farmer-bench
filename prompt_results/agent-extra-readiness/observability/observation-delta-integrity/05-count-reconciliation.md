# 05 — Count reconciliation

**Question:** does `noticeCountDelta` / `workOrderCountDelta` match the
added/removed ids in `changes`?

**Result: PASS for the exact-count identity; PASS with an edge-case defect
(F-03) when the 100-notice cap binds.**

## Source trace

`src/farmbench/engine/observe.ts#observationDelta` (lines 6636-6686):

```ts
const noticeChanges = optionalChanges('notices', previous.notices, current.notices);
const noticesAdded = noticeChanges['notices']?.added.length ?? 0;
const noticesRemoved = noticeChanges['notices']?.removedIds.length ?? 0;
const noticesDroppedDelta =
  (current.noticesDropped ?? 0) - (previous.noticesDropped ?? 0);
const noticeCountDelta = noticesAdded - noticesRemoved + noticesDroppedDelta;
...
workOrderCountDelta: current.workOrderCount - previous.workOrderCount
```

- `changes.notices` is computed from the **visible** (capped, sorted) slices
  via `optionalChanges` → `recordChanges` in
  `src/farmbench/engine/observe-alerts.ts:3171-3200`.
- `noticesDropped` is `allNotices.length - notices.length` from
  `src/farmbench/engine/observe-views.ts:7805`; `noticeCount` is `allNotices.length`
  (`observe-views.ts:8818`).
- Therefore `noticeCountDelta = (visible_cur - visible_prev) + (dropped_cur - dropped_prev)
  = allNotices_cur - allNotices_prev`, i.e. it **is** the full-count delta,
  mathematically. The prompt's hypothesis that it is independently derived from
  `state.notices.length` is not what the code does.
- `workOrderCountDelta` uses the same terminal-filtered list
  (`observe-views.ts:7331`) as `changes.workOrders`, so it equals
  `added - removedIds`.

## Probe — `probes/probe-05-count-reconciliation.seed1.ts`

Evidence class: `runtime-probed-seed1`. Seed 1, day 1, morning.

| Metric | Published | Changes-derived | Full before/after | Reconciles |
|---|---|---|---|---|
| `noticeCountDelta` | 1 | 1 (1 added, 0 removed, 0 dropped) | 1 (0 → 1) | yes |
| `workOrderCountDelta` | 1 | 1 (1 added, 0 removed) | 1 (0 → 1) | yes |

Added ids match: notice `NOTICE-INPUT-ETA-0-1`, work order `WO-001`. Removed id
lists empty.

## Cap edge case — `probes/probe-08-evidence-and-settlement.seed1.ts` part B

Evidence class: `seed1-state-fixture` (105 synthetic passive notices injected
into `session.run.state.notices` on a seed-1 run to bind the 100-notice cap).

| Scenario | `noticeCountDelta` | `noticesDroppedDelta` | `changes.notices` present | added | removed |
|---|---|---|---|---|---|
| baseline 105 total / 100 visible / 5 dropped | — | — | — | — | — |
| append `N-106` | 1 | 1 | yes | `N-106` | `N-006` (evicted) |
| prepend `A-000` | 1 | 1 | **no** | none | none |

## What works

- The count identity holds exactly when notices and work orders are below the
  cap; both deltas match the actual before/after full counts.
- `workOrderCountDelta` matches added/removed ids exactly.
- The `noticesDroppedDelta` offset correctly keeps `noticeCountDelta` truthful
  when the cap binds.

## What is broken or missing for an agent

- **F-03 (Medium):** at the cap boundary, an appended notice evicts a
  still-persisted notice (`N-006`) which appears in `changes.notices.removedIds`
  with no marker distinguishing "dropped from the capped view" from "resolved";
  and a prepended notice produces `noticeCountDelta: 1` with **no**
  `changes.notices` entry at all — the agent sees a count change but not the id
  or content. This is the real cap/count asymmetry: the count is honest, the id
  visibility is not.
- A zero `noticesDroppedDelta: 0` is emitted on every delta once either side
  has a defined `noticesDropped`; harmless but noisy.
