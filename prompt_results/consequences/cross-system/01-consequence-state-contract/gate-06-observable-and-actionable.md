# Gate 6 — Observable and actionable

| Trace element | Value |
|---|---|
| Public tool/action and schema | `get_observation`, `get_food_safety_status`, `get_herd_status`, `get_soil_report`, `get_action_capacity` |
| Registration/availability predicate | Read tools admitted in every phase; `observe.ts#buildObservation` |
| Handler | Observation builders read persisted state and validate enabling references |
| Engine mutation | None (read-only); `noticeEnablingTool` resolves codes to registered tools |
| Scheduler/Night caller | `observation` system slot in `CANONICAL_SYSTEM_ORDER` (reporting pass) |
| Persisted state | `NoticeState.code`/`enablingTool`/`yearIndex`; `AlertObservation` derived from state |
| Observation/alert | `observe-alerts.ts#finalizeAlert` fills severity + validated `enablingTool`; `#namedDeadlines` computes `daysUntil` and severity; `providers/prompt.ts#buildDayPrompt` records dropped critical/deadline alert ids |
| Recovery action | Alerts carry `enablingTool` pointing at the recovery tool (`get_soil_report`, `get_food_safety_status`, `manage_livestock`, etc.) |
| Buyer/disposal gate | Alert refusal reasons and buyer gate share the same persisted facts |
| Ledger/NAV settlement | Observation does not post; it discloses state-derived deadlines |
| Exact source symbol(s) | `observe.ts#buildObservation`, `observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines`, `providers/prompt.ts#buildDayPrompt` |
| Evidence class | source-verified |

**Gate verdict: Pass.** Alerts name cause, severity, affected ids, deadline
(where applicable) and a validated `enablingTool`; `namedDeadlines` filters
projection ids so only persisted settlement inputs become deadlines, and
`buildDayPrompt` records how many critical/deadline alerts were dropped so
observability cannot be silently overstated.
