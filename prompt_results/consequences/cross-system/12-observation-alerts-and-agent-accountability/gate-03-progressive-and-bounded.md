# Gate 3 - Progressive and bounded

**Verdict: PASS WITH CAVEATS**

Severity and deadlines mature under clamps, and alerts dedupe by id, but the disclosure of what was dropped is bounded more tightly than the documentation implies (OBS-07) and one advisory horizon check is not year-indexed (OBS-05).

## Chain under test

A busy day with more alerts, notices and deadlines than the prompt can carry. The progression is: engine fan-in -> id dedupe -> severity rank -> 25-alert slice -> deadline floor -> hard truncation floor.

## Trace tuple

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | Read-only `get_observation` (`observe` domain, phase `'*'`); no mutation schema involved | source-verified (`src/farmbench/tools/registry/observe.ts:312-362`) |
| Registration/availability predicate | `observe` entries are phase `'*'`; `availableToolsForState` admits them in every phase | source-verified (`registry.ts:1054-1088`) |
| Handler | `get_observation` invoke -> `src/farmbench/engine/observe.ts#buildObservation` | source-verified (`observe.ts:4013`) |
| Engine mutation | None: read-only projection over persisted `FarmState` | source-verified |
| Scheduler/Night caller | Not applicable to the read; the underlying state is written by Night tick systems | committed-artifact |
| Persisted state | `state.notices`, `state.obligations`, `state.scheduled`, work orders, fields, herds; observation never writes | source-verified |
| Observation/alert | `src/farmbench/engine/observe-views.ts#MAX_OBSERVED_NOTICES` = 100, actionable-first with pond priority (`observe-views.ts:5184-5234`); `src/farmbench/providers/prompt.ts` `MAX_PROMPT_ALERTS` 25, `MAX_PROMPT_DEADLINE_ALERT_FLOOR` 8, `MAX_DROPPED_CRITICAL_ALERT_IDS` 8, `MAX_DROPPED_DEADLINE_ALERT_IDS` 8 | source-verified (`observe-views.ts:30,5184-5234`; `prompt.ts:221-230`) |
| Recovery action | Enabling tools are front-loaded into the 200-name prompt slice by `#visibleToolNames` | source-verified (`prompt.ts:321-371`) |
| Buyer/disposal gate | Not touched by the read; no caller flag can clear a gate | source-verified (gates read state only) |
| Ledger/NAV settlement | None from the read; `finance.navCents` is the same terminal-basis NAV snapshot used by scoring (`terminalNavCents`) | source-verified (`observe.ts:4398-4401`) |
| Exact source symbols | `MAX_OBSERVED_NOTICES`, `MAX_PROMPT_ALERTS`, `MAX_PROMPT_DEADLINE_ALERT_FLOOR`, `MAX_DROPPED_CRITICAL_ALERT_IDS`, `MAX_DROPPED_DEADLINE_ALERT_IDS`, `selectPromptAlerts`, `truncatePromptToFloor`, `mergeAlertsById`, `alertPriority` | source-verified |
| Evidence class | source-verified | - |

## Proof

- Dedupe is explicit and severity-aware: `src/farmbench/engine/observe-alerts.ts#mergeAlertsById` keeps the highest-severity row per id and the first on ties (`observe-alerts.ts:4688-4710`); `selectPromptAlerts` sorts by `alertPriority` then id and calls `uniqueBy(id)` (`prompt.ts:282-290`). Duplicate count is returned and added to `alertsDropped`.
- Severity ordering covers `critical` (0), `high` (1), `medium` (2), `low` (3), unknown (4) (`observe-alerts.ts:4674-4684`).
- The alert trim step keeps the top 25 and then adds up to 8 deadline-bearing alerts from beyond the cap (`prompt.ts:709-746`).
- The hard floor retains up to 8 critical alerts, up to 8 dropped critical alerts with cause/deadline/enabling tool, all distinct critical enabling tools (sliced to 25), the 8 nearest deadlines, 8 dropped warnings and 8 nearest dropped deadlines, plus memory and opportunities when `preserveDecisionSections` is set (`prompt.ts:378-484`).
- Year arithmetic in deadlines is absolute: `DeadlineObservation` carries `dueYearIndex`/`dueDay`, `src/farmbench/engine/observe-alerts.ts#daysUntilYearDay` computes `(dueYear - year) * 365 + dueDay - day`, and `#scheduledDeadline` uses the scheduled item's `dueYearIndex ?? yearIndex` (`observe-alerts.ts:546-581`).

## Gaps

- **OBS-07 (Low)** - `PromptWindow.droppedCriticalAlertIds`, `#droppedDeadlineAlertIds` and `#droppedCriticalEnablingTools` are each sliced to 8, so a 9th dropped critical alert is represented only by `criticalAlertsDropped`. The truncation payload itself aggregates enabling tools from every dropped critical alert before its own slice (`prompt.ts:423-428`), so the prompt is better than the window record.
- **OBS-05 (Low)** - `domainObservationAlerts` ages forecasts with `clock.day >= forecast.day + forecast.horizonDays` (`observe-alerts.ts:3291`), ignoring `ForecastRecordState.yearIndex` (`src/farmbench/engine/state/sensing-state.ts:88-99`); a forecast made late in a crop year is never flagged, and one from a prior year can be flagged early.
- Bounded by design: at most 100 engine notices survive into the observation and the newest 25 into the prompt; `noticeCount`/`noticesDropped` disclose the loss (`observe-views.ts:5234,6036-6037`; `prompt.ts:703-708`).
