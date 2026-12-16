# Stage 7 - Enabling-tool survival

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- For alerts, enabling tools are explicitly preserved and recorded: the floor cut
  collects enabling tools of critical alerts (kept and dropped) into
  `criticalEnablingTools` (prompt.ts:419-428), and the window reports
  `droppedCriticalEnablingTools` from the dropped alert slice
  (prompt.ts:908-936, `MAX_DROPPED_CRITICAL_ALERT_IDS`).
- `visibleToolNames` front-loads enabling tools named by ranked alerts,
  deadlines, notices and due herd care (prompt.ts:321-370), so the text tool line
  should list them before the 200-name cap.
- Critical dropped alerts are summarized with id, cause, deadline and enabling
  tool in the floor JSON (prompt.ts:388-403, 458-463).

## What is broken or missing

- **Notices are the exception:** the notice trim (prompt.ts:701-708) records no
  dropped notice ids or enabling tools, and no later step protects them. A notice
  whose enabling tool appears nowhere else can be lost silently; the floor block
  does not include notices.
- `droppedCriticalEnablingTools` is computed only from the *alert* slice, not
  from notices or deadlines, so its name overstates coverage.
- The 200-name tool line is built before trimming, from the untrimmed alerts/notices;
  it may list a tool whose notice is later dropped (harmless) while a notice's tool
  that is trimmed out is still listed (also harmless), but the reverse - a tool
  needed by a surviving notice that was never ranked high enough to make the 200 -
  is possible with a busy farm.

## Fix

- Protect enabling-tool-bearing notices in the notice step or record their drop, extend `droppedCriticalEnablingTools` to notices/deadlines, and rank enabling tools from the post-trim observation.
