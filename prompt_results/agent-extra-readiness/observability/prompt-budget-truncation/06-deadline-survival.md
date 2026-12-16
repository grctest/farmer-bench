# Stage 6 - Deadline survival

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Alert trimming keeps `MAX_PROMPT_ALERTS = 25` ranked alerts plus a floor of up
  to `MAX_PROMPT_DEADLINE_ALERT_FLOOR = 8` deadline-bearing alerts that would
  otherwise be dropped (prompt.ts:222-230, 709-746), and records the dropped
  deadline ids (`MAX_DROPPED_DEADLINE_ALERT_IDS = 8`, prompt.ts:739-743).
- The char-level `truncatePromptToFloor` (prompt.ts:378-479) embeds a JSON block
  with up to 8 critical alerts, dropped critical alerts (id, cause, deadline,
  enabling tool), critical enabling tools, up to 8 deadlines with `daysUntil`,
  `dueDay` and enabling tool, plus nearest dropped deadlines - so the only
  approaching deadline survives even a hard cut.
- `preserved.memory` and (with `preserveDecisionSections`) opportunities are
  carried into the same block (prompt.ts:474-478).

## What is broken or missing

- The deadline array itself is not trimmed, but it is also not *protected*: the
  floor cut keeps only `observation.deadlines.slice(0, 8)` (prompt.ts:464-471),
  and the observation deadline list is sorted by `daysUntil` (observe-views.ts:5127-5129),
  so the nearest 8 survive - good - but a deadline beyond the first 8 with a
  nearer enabling action is lost without an id list.
- Notices carrying deadlines are not represented at all in the floor block.
- The floor block can itself be truncated by `MAX_CRITICAL_RESULT_PREVIEW_CHARS`
  (prompt.ts:263-269), so with many criticals the deadline list can be cut mid-JSON
  (a `.slice` on the serialized string).

## Fix

- Add `droppedDeadlineIds` for the deadline slice, include deadline-bearing notices, and cap each sub-list before serializing rather than slicing the final string.
