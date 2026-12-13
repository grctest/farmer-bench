# Stage: alerts

Design intent: `lat.md/providers.md#Agent observability` says the highest-severity alerts survive, deduplicated by id, and dropped critical alerts are reported with their enabling tools. The prompt asks that no more than the documented number of critical alerts and deadlines are dropped.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | Alerts ride the observation and the prompt window record. |
| Reachable | Yes | any state that manufactures alerts. |
| Executed | Yes | `selectPromptAlerts` and the alert trim step run inside `buildDayPrompt` (`src/farmbench/providers/prompt.ts:494`, `:702-750`). |
| Effective | Yes | alerts are sorted by `alertPriority` then id; the top 25 are kept, plus up to 8 deadline-bearing extras (`:702-720`). |
| Observable/recoverable | Yes | dropped critical ids, causes, deadlines and enabling tools are retained past the floor (`:420-461`). |
| Settled/durable | Yes | `PromptWindow` publishes `criticalAlertsDropped`, `droppedCriticalAlertIds`, `droppedDeadlineAlertIds` (`:66-92`). |
| Repeatable/economical | Yes | deterministic sort with code-unit id tie-break. |

## Per-stage trace

- **Ranking:** `ALERT_SEVERITY_PRIORITY = {critical:0, high:1, medium:2, low:3}`, fallback 4 (`src/farmbench/engine/observe-alerts.ts:4066-4075`).
- **Per-domain caps:** `capAlertsByPriority` uses the same order (`:4031-4040`).
- **Prompt cap:** `MAX_PROMPT_ALERTS = 25`, `MAX_PROMPT_DEADLINE_ALERT_FLOOR = 8` (`src/farmbench/providers/prompt.ts:217-220`); the kept set is `slice(0, 25)` plus deadline-bearing extras, and the dropped critical slice is recorded (`:702-750`).
- **Tool reachability:** `visibleToolNames` sorts alerts by the same priority and pushes each `enablingTool` before expansion/tail names (`:324-360`).
- **Floor payload:** `truncatePromptToFloor` keeps at most 8 critical alerts and 8 nearest deadlines with enabling tools (`:375-481`).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/observe-alerts.ts#alertPriority`, `src/farmbench/providers/prompt.ts#selectPromptAlerts`.
- **Evidence class:** source-verified.

## Notes

The old ranking gap (`critical` falling through to the fallback) is fixed. The alert ceiling now behaves for every current severity, including a future `critical` producer.
