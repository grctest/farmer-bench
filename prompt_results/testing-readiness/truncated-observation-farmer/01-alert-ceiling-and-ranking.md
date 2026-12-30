# 01 — Alert ceiling and ranking

## Scope

No more than the documented number of critical alerts and deadlines may be dropped, and ranking must put severity and deadlines ahead of any cap.

## Design intent

- `lat.md/providers.md#Agent observability` — `buildDayPrompt` keeps the highest-severity alerts, deduplicates by id and reports dropped counts; on overflow `truncatePromptToFloor` keeps a marker plus at most 8 critical alerts and 8 nearest deadlines.
- `lat.md/tools.md#Observations` — alerts and deadlines are projected from persisted state and sorted before slicing.
- Code: `src/farmbench/engine/observe.ts#buildObservation` sorts alerts with `alertPriority` then `byId` and deadlines by `daysUntil` then `byId`; `src/farmbench/providers/prompt.ts#selectPromptAlerts` re-ranks; `MAX_PROMPT_ALERTS = 25`, `MAX_PROMPT_DEADLINE_ALERT_FLOOR = 8`, `MAX_DROPPED_CRITICAL_ALERT_IDS = 8`, `MAX_DROPPED_DEADLINE_ALERT_IDS = 8`.

## Observed behaviour (`runtime-probed`, seed 1)

Baseline (`seed 1`) observation: 18 alerts ordered high → medium → low (`alertOrderIsSeverityFirst: true`), 7 deadlines ordered `0, 14, 14, 29, 30, 59, 284`.

Flooded state: 112 alerts (43 high, 11 medium, 58 low), 24 deadline-bearing alerts, 7 deadlines.

`buildDayPrompt(noisySession, 0, 12000, { minPromptChars: 4000 })`:

- `truncated: true`, `overflow: false`, `promptChars: 11999`.
- `alertsDropped: 79`, `criticalAlertsDropped: 10`, `droppedCriticalAlertIdsTotal: 10`.
- `droppedCriticalAlertIds` is capped at 8 ids while the total remains 10.
- `droppedDeadlineAlertIdsTotal: 16`, `droppedDeadlineAlertIds` capped at 8.
- `droppedCriticalEnablingTools: ["manage_fish_pond", "manage_livestock"]` (deduplicated).
- Floor payload keeps `criticalAlerts: 8` (all `severity: high`), `droppedCritical: 8`, `deadlines: 7`, `nearestDeadlines: 8`.

## State changes, rejection codes, score effects

None. Prompt shaping is read-only; the probe did not mutate farm state and no scoring/Nav path was touched.

## Verdict

**Pass** for the documented ceiling. The retained 25 alerts are the severity-ranked head; the surplus critical alerts (10) are dropped by the documented 25-alert cap and are reported via `criticalAlertsDropped`, `droppedCriticalAlertIds`, `droppedCriticalAlertIdsTotal` and `droppedCriticalEnablingTools`. Deadlines are preserved (7 present, 8 nearest in the floor payload).

## Residual notes

- The trim step appends up to 8 extra deadline-bearing alerts after the 25 retained, without re-sorting; the prompt's alert array is therefore not strictly severity-ordered after the trim when that floor engages. The floor payload and `selectPromptAlerts` remain ranked.
- `MAX_PROMPT_ALERTS = 25` means any world with more than 25 critical alerts necessarily drops critical alerts. That matches the documented cap, but the prompt's "no more than the documented number" accepts it only because the drop is counted.

