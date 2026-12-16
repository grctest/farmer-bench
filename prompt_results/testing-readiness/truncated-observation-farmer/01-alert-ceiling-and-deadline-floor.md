# Alert ceiling and deadline floor

## What the design promises

- `lat.md/providers.md#Agent observability`: `buildDayPrompt` keeps the highest-severity alerts, deduplicates by id and reports dropped counts; on overflow `truncatePromptToFloor` keeps a marker plus at most 8 critical alerts and 8 nearest deadlines.
- `lat.md/tools.md#Observations`: notice volume is one bounded, actionable-first slice and `noticeCount`/`noticesDropped` come from the same merged list.

## What the code does (source-verified)

- `src/farmbench/providers/prompt.ts#selectPromptAlerts` sorts by `alertPriority` (`src/farmbench/engine/observe-alerts.ts#alertPriority`: critical 0, high 1, medium 2, low 3, unknown 4) then by id, and collapses duplicate ids keeping the highest-severity row.
- The `alerts` trim step (`prompt.ts` trimSteps, name `'alerts'`) keeps the first `MAX_PROMPT_ALERTS` = 25 ranked alerts, then adds up to `MAX_PROMPT_DEADLINE_ALERT_FLOOR` = 8 deadline-bearing alerts from beyond the cap. So a critical alert can only be dropped after every non-critical ranked row is already ahead of it - i.e. never while a lower-severity row survives.
- Dropped critical ids are recorded (`MAX_DROPPED_CRITICAL_ALERT_IDS` = 8), as are dropped deadline ids (`MAX_DROPPED_DEADLINE_ALERT_IDS` = 8), and the full dropped slice is passed to `truncatePromptToFloor`.
- `truncatePromptToFloor` embeds `criticalAlerts` (first 8 critical), `droppedCritical` (first 8 by rank), `criticalEnablingTools` (deduped, capped at 25), `deadlines` (first 8) and `nearestDeadlines` (first 8 of the dropped slice, sorted by `deadlineDay`) in the floor JSON.

## Verdict

PASS. The ceiling is severity-first and the floor preserves both the critical cause and the nearest deadlines. Note only that the 8+8 caps are fixed floors: with more than 16 simultaneously critical/deadline alerts the remainder survive only as aggregate counts (`criticalAlertsDropped`), not as ids.
