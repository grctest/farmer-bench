# Gate 5 — Persistent

**Verdict: Partially functional (source-verified).** Deadlines, notices and enabling tools survive ticks, replay and the year boundary; the prompt floor keeps critical alerts and nearest deadlines. Persistence is weakened by `missing` observability dropping rows with no count (F-01) and by the floor's 8-critical cap (F-05).

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `get_observation`, `get_notices`, `get_upcoming_obligations` (read) and every tool named by `enablingTool` |
| Registration/availability predicate | `availableToolsForState`; the prompt slice's `visibleToolNames` front-loads alert/deadline/notice enabling tools |
| Handler | `observe.ts#buildObservation`, `observe.ts#observationDelta`; `providers/prompt.ts#buildDayPrompt`; `runner/dispatcher.ts#observationWithSessionContext` |
| Engine mutation | None for persistence; notices/damage are written by their originating handlers and persisted on `state` |
| Scheduler/Night caller | `engine/tick.ts`; `assertNoticeStableIdReemission` runs on event cleanup |
| Persisted state | `state.notices`, `state.obligations`, contract year/day seams, `field.*` carry markers, pond/withdrawal state |
| Observation/alert | `namedDeadlines` recomputes `daysUntil` via `daysUntilYearDay`; `mergeNoticesById` dedupes; `mergeAlertsById` dedupes; `observation.deadlines` sorted by `daysUntil` |
| Recovery action | The enabling tool stays in the prompt slice until its source alert/deadline disappears |
| Buyer/disposal gate | Reads persisted state and is unaffected by prompt truncation |
| Ledger/NAV settlement | `computeNav`; `navSnapshot` caches by state identity with optional verification |
| Exact source symbol | `observe-alerts.ts#daysUntilYearDay`, `core/ids.ts#uniqueNoticeId`, `prompt.ts#truncatePromptToFloor`, `dispatcher-transcript.ts#boundToolResultData` |
| Evidence class | source-verified |

## Supporting checks

- **Year boundary:** `daysUntilYearDay(dueYearIndex, dueDay, yearIndex, day)` returns `(dueYearIndex-yearIndex)*365 + dueDay - day`, so a deadline crossing day 365 keeps a positive distance. `observationDelta` returns the full `current` observation whenever `yearIndex` or `day` changes, so no spurious delta omits the cross-year row.
- **Prompt floor:** `truncatePromptToFloor` republishes `criticalAlerts` (first 8), `droppedCritical` (ids, message, enablingTool, deadlineDay), `criticalEnablingTools`, `deadlines` (first 8) and `nearestDeadlines`.
- **Result bounding:** `boundToolResultData` preserves critical alerts/deadlines in `decisionCriticalPreview` for results over 512 KiB.
- **Notice dedup:** `uniqueNoticeId` allocates above the highest existing sequence; `assertNoticeStableIdReemission` enforces a stable id for a re-emitted event key.
- **No phantom warnings:** alerts are derived from live state on each call; once the underlying state clears, the alert disappears (no persisted "active alert" record to linger).

## Gaps logged

- **F-01 (Medium)** — at `missing` observability, `withoutRecord` drops 20% of `alerts` and `deadlines` per id, and the observation publishes no alert/deadline count (only `noticesShown`). A deadline can disappear with no trace.
- **F-05 (Low)** — the prompt floor retains only the first 8 critical alerts; with >25 critical alerts, ids 9..25 are neither in `criticalAlerts` nor in `droppedCritical`/`droppedCriticalAlertIds`.
- **F-09 (Low)** — `truncatePromptToFloor` slices `observation.deadlines` to 8 assuming sorted order; the forced-liquidation deadline is appended after the sorted list (`publishedDeadlines`) and is the first row cut.
