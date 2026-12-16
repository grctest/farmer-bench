# Stage 5 - Count integrity

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `noticeCount: allNotices.length` (observe-views.ts:6015) is the merged total -
  persisted notices plus synthetic cold-exposure notices - not the visible list
  length.
- `noticesDropped = allNotices.length - notices.length` (observe-views.ts:5213)
  is published when nonzero (observe.ts:4383), and
  `actionableNotices: actionableNotices.length` (observe-views.ts:6017) is
  published too (observe.ts:4384).
- So the reported count never understates the drops: visible + dropped = total
  by construction.

## What is broken or missing

- The counts are absolute, not keyed by class: an agent cannot tell whether the dropped notices were actionable or passive (`actionableNotices` counts the *total* actionable, not the kept ones; with the pond priority all actionable are kept when <= 100, but the relationship is implicit).
- The prompt's later 25-notice trim reports no count at all (stage 6), so the number the agent finally sees can be far below `noticeCount` with no second disclosure.

## Fix

- Publish `actionableNoticesKept`/`passiveNoticesDropped` explicitly, and carry the prompt trim's dropped notice ids in `PromptWindow`.
