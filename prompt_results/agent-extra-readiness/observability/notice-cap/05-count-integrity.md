# Stage 5 — Count integrity

Persona step: confirm `noticeCount` reports the total while the list is truncated, without claiming an undercount.

## Source-verified

`src/farmbench/engine/observe.ts#buildObservation:2449` sets `noticeCount: state.notices.length` — the full retained notice array. `notices` is the capped slice (≤100, `observe-views.ts:2983-2988`) and `noticesDropped` is emitted when the two differ (`observe.ts:2450`). `actionableNotices` is emitted when >0 (`2451`). `Observation.noticeCountDelta` (`observe.ts:2748-2750`) is computed from the two totals. `lat.md/tools.md#Observations` describes the volume cap as a display cap, not a state cap.

## Runtime probe (seed 1)

Synthetic burst of 150 actionable notices: `noticeCount:150`, `visible:100`, `noticesDropped:50`, `actionableNotices:150`. Natural probe after three `end_phase` calls: `noticeCount:6`, visible 6, no `noticesDropped`. Count is exact in both cases.

## What works / what is broken

- **Works**: the reported count is the true total; the gap is honest (`noticesDropped` present); no undercount claim is warranted.
- **Broken / missing**: `actionableNotices` reports 150 even though only 100 actionable notices are visible, so an agent reading only that field may assume 150 actionable entries are present in the slice. It is a count, not a visible length.
- **Fix**: rename/document `actionableNotices` as `totalActionableNotices` (additive alias) or add `visibleActionableNotices`, so the count/visible distinction is explicit. Keep `noticeCount` unchanged.
