# Stage 3 - Cap mechanics

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `MAX_OBSERVED_NOTICES = 100` (`src/farmbench/engine/observe-views.ts`,
  observe-views.ts:30).
- Selection (observe-views.ts:5179-5213):
  1. split merged notices into actionable (has `enablingTool`) and passive;
  2. keep all pond-priority actionable notices first (`POND_*` code or
     `manage_fish_pond`/`harvest_fish_pond` tool);
  3. fill with the *last* N other actionable notices;
  4. give any remaining room to the last N passive notices;
  5. sort the result by id.
- `allNotices` merges persisted notices and synthetic cold-exposure notices
  (observe-views.ts:5163-5177), so the cap covers the merged feed.

## What is broken or missing

- "Last-N" is array order (roughly insertion/day order) for the non-priority
  actionable notices, so an older actionable notice with an enabling tool can be
  pushed out by newer ones; only pond notices are protected.
- Notices have no severity (see stage 2), so there is no principled priority
  beyond the pond prefix.
- Passive notices can be entirely dropped when 100 actionable exist; that is by
  design but not disclosed per-notice.

## Fix

- Rank actionable notices by (severity, deadline, recency) before slicing instead of protecting one hard-coded family, and publish the drop counts per class.
