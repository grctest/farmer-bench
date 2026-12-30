# 03 — Cap mechanics

## Scope

Confirm the feed is a last-100 slice and that a burst can push a late notice out of it.

## What works

- `MAX_OBSERVED_NOTICES` is exactly `100` (`src/farmbench/engine/observe-views.ts:138`; re-exported from `src/farmbench/engine/observe.ts:4985`).
- Every observation rebuilds `allNotices` from `state.notices` plus the synthetic cold-exposure notices, then slices (`src/farmbench/engine/observe-views.ts:7747-7798`):
  1. split into `actionableNotices` (have an `enablingTool`) and `passiveNotices`;
  2. protect pond notices (`POND_*` code or `manage_fish_pond` / `harvest_fish_pond` enabling tool) into `keptPriority`;
  3. keep the last `100 - keptPriority.length` other actionable notices (`keptOther`);
  4. if fewer than 100 actionable were kept, fill the remaining room with the last passive notices;
  5. sort the final ≤100 set by `byId`.
- So the cap is applied every time the view is built, not stored in the state; the agent cannot see more than 100 notices via `get_observation` regardless of how many exist.

## Evidence

- `injected-state-probe` (seed 1, 130 notices): `noticeCount 130`, `notices.length 100`, `noticesDropped 30`; 10/10 pond notices retained; 30 notices omitted.
- `runtime-probed` (seed 1, `end_phase` only): `noticeCount` reached 103 on day 23 and the observation showed exactly 100, with `noticesDropped 3` — the cap binds naturally in a seed-1 year, not just under injection.
- `injected-state-probe` (60 actionable + 60 passive): 100 shown (60 actionable + 40 passive), `noticesDropped 20`; actionable notices are not displaced while they fit.

## Gaps for an AI agent

- The slice is the last-N of `allNotices` in insertion order before the id sort, and notices carry no expiry or severity, so "which notices got dropped" is purely a function of emission order. That is stable within a state, but not a signal the agent can reason about.
- The cap is correct; the prompt layer then re-chunks it to 25 (see [05-count-integrity.md](05-count-integrity.md)).
