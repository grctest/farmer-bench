# Gate 3 — Progressive and bounded

**Verdict: Partially functional (source-verified).** Severity escalates under clamps and alerts dedupe without dropping critical alerts, but bounded slices do have edge-case losses (F-05, F-06) and notices are not severity-ranked (F-02).

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `get_observation`; prompt slice built by `buildDayPrompt`; schema via `exportToolSchemas` |
| Registration/availability predicate | `providerVisibleTools` / `availableToolsForState`; alert enabling tools filtered by `availableTools` in `visibleToolNames` |
| Handler | `observe.ts#buildObservation`; `observe-alerts.ts#domainObservationAlerts`, `#namedDeadlines`, `#finalizeAlert`; `providers/prompt.ts#buildDayPrompt` |
| Engine mutation | None (observation path); severity is recomputed from persisted state/dates |
| Scheduler/Night caller | Tick advances `clock.day`, driving `daysUntil` and severity escalation |
| Persisted state | `state.notices`, `state.fields`, `state.livestock`, contracts, obligations |
| Observation/alert | `mergeAlertsById` keeps highest severity on duplicate ids; `selectPromptAlerts` sorts by `alertPriority` then `byId`; `namedDeadlines` escapes `low`/`medium`/`high` by `daysUntil` |
| Recovery action | Alert `enablingTool` leads the 200-name prompt slice (`visibleToolNames`) |
| Buyer/disposal gate | Unchanged by alert bounding; reads persisted state |
| Ledger/NAV settlement | Unchanged by alert bounding |
| Exact source symbol | `observe-alerts.ts#alertPriority`, `observe-alerts.ts#mergeAlertsById`, `providers/prompt.ts#selectPromptAlerts`, `providers/prompt.ts#truncatePromptToFloor` |
| Evidence class | source-verified |

## Supporting checks

- Deadline severity: `daysUntil < 0 || daysUntil <= 1 ? 'high' : daysUntil <= 3 ? 'medium' : 'low'` (`namedDeadlines`).
- Alert ranking: `ALERT_SEVERITY_PRIORITY = { critical:0, high:1, medium:2, low:3 }`; unknown severities sort last (4).
- Prompt alert cap = 25 (`MAX_PROMPT_ALERTS`), with an extra deadline floor of 8 (`MAX_PROMPT_DEADLINE_ALERT_FLOOR`); dropped critical ids bounded to 8, with totals published (`droppedCriticalAlertIdsTotal`).
- Notice cap = 100 (`MAX_OBSERVED_NOTICES`), noticesDropped counted; priority only for pond notices, then recency.
- Alerts carry `severity`, `deadlineDay` (only where explicitly set), `data`, `requires`.

## Gaps logged

- **F-02 (Medium)** — notices have no published severity; `noticeSeverity` is computed in `noticeEnablingTool` then discarded by the observation notice mapper, so a high-severity notice below a wall of newer notices is dropped by recency.
- **F-05 (Low)** — `truncatePromptToFloor` renders `criticalAlerts` as only the first 8 critical alerts plus `droppedCritical` (only those removed by the 25-alert trim step). With >25 critical alerts, critical ids 9..25 disappear from the floor payload and are not in `droppedCriticalAlertIds`.
- **F-06 (Low)** — `domainAlert` takes only (id, message, tool, severity); progressive window alerts such as `broiler:heat_window`, `colostrum:window`, `withdrawal:*`, `herd:heat_window` carry no structured `deadlineDay`.
