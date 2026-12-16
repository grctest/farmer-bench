# Findings and fixes - notice cap

**Verdict: READY-WITH-GAPS.** The observation cap is honest and stable; the
prompt trim silently re-drops notices with no severity or enabling-tool
protection and no record.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - Prompt trim drops notices unprotected and unrecorded

- Evidence: `src/farmbench/providers/prompt.ts#buildDayPrompt` trims notices
  first to `slice(-25)` (prompt.ts:701-708); `PromptWindow` records dropped alert
  ids/enabling tools but no notice fields (prompt.ts:68-80, 908-936). The
  upstream list is the id-sorted, actionable-first 100-cap slice
  (`src/farmbench/engine/observe-views.ts`, observe-views.ts:5179-5213).
- Impact: on a busy day the only notice carrying an enabling tool can disappear
  from the model prompt while the observation claimed it was kept.
- Fix: rank notices by severity/deadline and trim last; record
  `droppedNoticeIds` and `droppedNoticeEnablingTools` in `PromptWindow`.

## Medium

### F2 - Notices carry no severity, so the cap cannot prioritize

- Evidence: `NoticeObservation` is `{id, code, message, day, yearIndex, phase,
  date, enablingTool}` (observe-views.ts:5163-5176); `AlertObservation.severity`
  exists but notices have no equivalent.
- Fix: add a severity/domain derived centrally from `code` (or persisted).

### F3 - Priority protection is pond-only

- Evidence: priority set filters `POND_*`/`manage_fish_pond`/`harvest_fish_pond`
  (observe-views.ts:5189-5207); everything else is last-N.
- Fix: rank all actionable notices, not one family.

### F4 - Dedup report is behind an env flag

- Evidence: `assertNoticeStableIdReemission` runs only when
  `FARMBENCH_VALIDATE_SUMMARY === '1'` (`src/farmbench/engine/tick.ts`,
  tick.ts:17-19, 110-115).
- Fix: run in the summary tier by default.

## Low

### F5 - Id order is not chronological

- Evidence: final sort by id (observe-views.ts:5209-5212) after a recency-based slice.
- Fix: keep the hash-stable sort but document it, or add a presentation order.

### F6 - No burst probe

- Evidence: none found in the test tree for >100 notices; see stage 8.
- Fix: add the probe described in stage 8.

## Verified working (not findings)

- The cap is exactly 100 and applies to the merged feed
  (observe-views.ts:30, 5163-5213).
- `noticeCount` is the merged total and `noticesDropped` reconciles it
  (observe-views.ts:6015-6017).
- The visible list is sorted by UTF-16 code units (observe-alerts.ts:4687-4697).
- `get_notices` pages the full store, so dropped rows remain retrievable
  (`src/farmbench/tools/registry/observe.ts`).
