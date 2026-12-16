# Findings and fixes - prompt budget truncation

**Verdict: READY-WITH-GAPS.** Alerts, deadlines and enabling tools are protected
through the floor cut; notices are cut first with no protection or record.
Evidence: source-verified; runtime-probed: none (a busy late-season scripted run
was too heavy for this audit).

## High

### F1 - Notice trim is unprotected, first, and unrecorded

- Evidence: `src/farmbench/providers/prompt.ts#buildDayPrompt` step 1 is
  `notices.slice(-25)` on an id-sorted list (prompt.ts:701-708); `PromptWindow` records dropped
  alert ids/tools but no notice fields (prompt.ts:68-80, 920-945); the observation list is the
  actionable-first 100-cap id-sorted slice (`src/farmbench/engine/observe-views.ts`,
  observe-views.ts:5179-5213), and notices carry no severity
  (observe-views.ts:5163-5176).
- Impact: the only notice carrying an enabling tool can vanish from the model prompt, silently.
- Fix: rank notices (severity/deadline/enabling tool) and trim last, or record
  `droppedNoticeIds`/`droppedNoticeEnablingTools` and include them in the floor block.

## Medium

### F2 - Deadline floor covers alerts but not the deadline list or notices

- Evidence: alert floor `MAX_PROMPT_DEADLINE_ALERT_FLOOR = 8`
  (prompt.ts:225-230, 709-746); the floor block keeps only
  `deadlines.slice(0, 8)` with no dropped ids (prompt.ts:464-471).
- Fix: add dropped deadline ids and include deadline-bearing notices.

### F3 - Floor JSON is sliced as a string

- Evidence: `CRITICAL: ...`.slice(0, `MAX_CRITICAL_RESULT_PREVIEW_CHARS`)
  (prompt.ts:263-269).
- Impact: with many criticals the JSON is cut mid-record, losing the last entries (possibly the deadline).
- Fix: cap each sub-list before serialization.

### F4 - `droppedCriticalEnablingTools` covers only alerts

- Evidence: derived from `droppedAlertSlice` (prompt.ts:908-916).
- Fix: extend to notices and deadlines or rename.

### F5 - Window discovery can silently shrink to 12k

- Evidence: explicit > contextTokens x 4 > 12,000 fallback, degraded flag
  (`src/farmbench/providers/session.ts#discoverObservationChars`;
  `lat.md/providers.md#Session loop`).
- Fix: record context source and reserved output tokens in the window.

## Low

### F6 - Trim order is not justified by decision value

- Evidence: weather/reputation dropped before yesterday
  (prompt.ts:851-871).
- Fix: document or data-drive the order.

### F7 - No busy-day committed probe

- Evidence: no test captures a transcript and asserts deadline/tool survival
  (stage 8).
- Fix: add the tight-budget unit test.

## Verified working (not findings)

- Trimming runs only while over budget, in a fixed recorded order
  (prompt.ts:874-881).
- The alert step keeps a deadline floor and records dropped deadline ids
  (prompt.ts:709-746).
- The char-level floor cut preserves critical alerts, their enabling tools and
  the nearest deadlines (prompt.ts:378-479).
- `overflow`, `estimatedChars` and `trimmedSections` are published
  (prompt.ts:920-945).
- The usable window has a 4,000-char floor
  (`src/farmbench/providers/session.ts#MIN_USABLE_PROMPT_CHARS`).
