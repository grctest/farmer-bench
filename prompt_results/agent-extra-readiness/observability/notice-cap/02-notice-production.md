# Stage 2 - Notice production

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Notices are `NoticeState` records appended to `state.notices` by engine systems
  (emitted through `effects` `emit` or direct appends), for example
  `WORK_ORDER_COMPLETE` (`src/farmbench/engine/scheduler/index.ts`,
  scheduler/index.ts:1204-1210), dominance (`finance.ts:3153-3170`), emergency
  incidents (`src/farmbench/engine/emergency-response.ts`) and the
  infrastructure Night pass.
- `src/farmbench/core/ids.ts#uniqueNoticeId` (ids.ts) suffixes a repeated base
  starting at `-2` so several notices in one tick do not collide with the
  uniqueness invariant, and `stableNoticeId` derives an id from the event key
  alone so a replay cannot mint a suffixed twin.
- `src/farmbench/engine/state/invariants-notice-dedup.ts#assertNoticeStableIdReemission`
  checks the stable-id property when `FARMBENCH_VALIDATE_SUMMARY` is enabled
  (`src/farmbench/engine/tick.ts`, tick.ts:110-115).

## What is broken or missing

- Notice ids are opaque strings with no embedded severity or domain; the
  only classification is the `code` prefix (for example `POND_` used by the cap
  priority rule, observe-views.ts:5189-5197).
- The stable-id re-emission check is behind an environment flag, not always on.

## Fix

- Add a structured `severity`/`domain` to the notice record (or derive them centrally from `code`) so caps and prompts can prioritize without prefix matching; run the dedup assertion in the summary tier.
