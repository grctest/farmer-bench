# Stage 6 - Enabling-tool loss

**Verdict:** BROKEN (guarantee not held)
**Evidence:** source-verified; runtime-probed: none.

## What works

- The observation's 100-cap keeps actionable notices ahead of passive ones, so an enabling-tool notice is never dropped while a passive one is kept (observe-views.ts:5179-5213).
- Pond notices, which carry due-day risk, are protected first (observe-views.ts:5185-5207).
- `noticesDropped` and `actionableNotices` tell the agent a gap exists
  (observe-views.ts:6015-6017).

## What is broken or missing

- **The prompt trim re-drops notices with no protection.** `src/farmbench/providers/prompt.ts#buildDayPrompt` runs `notices` as the *first* trim step: `value.notices.slice(-25)` (prompt.ts:701-708). It keeps the last 25 by array order - which is id-sorted from the observation, not by severity or enabling tool - before alerts, transcript, postings or events are trimmed.
- The prompt window records `droppedCriticalAlertIds`, deadline drops and
  `droppedCriticalEnablingTools` for alerts (prompt.ts:694-746, 908-936), but no
  dropped notice ids or dropped notice enabling tools.
- Since notices have no severity field, the one dropped notice may be the only
  carrier of an enabling tool, exactly as the prompt suspects.

## Fix

- Protect actionable notices in the trim step (or trim by severity/deadline after ranking), and add `droppedNoticeIds`/`droppedNoticeEnablingTools` to `PromptWindow` alongside the alert fields. Move the notice step after the alert/deadline floor so decision-critical content is cut last.
