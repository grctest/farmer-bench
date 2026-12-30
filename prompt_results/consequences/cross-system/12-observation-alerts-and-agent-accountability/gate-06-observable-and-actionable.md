# Gate 6 — Observable and actionable

**Verdict: Partially functional (source-verified).** Cause, severity, ids, progression and an enabling tool are present on the main alert/deadline paths, and the tool resolves in `providerVisibleTools`. But `missing` observability withholds rows without counts (F-01), notices lack severity (F-02), progressive window alerts lack a structured deadline (F-06), and the floor loses critical ids past 8 (F-05).

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `get_observation` (`mode:'full'`/`'delta'`), `get_field_status`, `get_herd_status`, `get_food_safety_status`, `get_postharvest_status`, `get_nav_breakdown` |
| Registration/availability predicate | `providerVisibleTools()` (admitted) and `availableToolsForState(state, phase)`; alert/deadline enabling tools validated against `installedToolNames` |
| Handler | `observe.ts#buildObservation`; `providers/prompt.ts#buildDayPrompt`; `observe-alerts.ts#domainObservationAlerts`, `#namedDeadlines` |
| Engine mutation | None (read); enabling action mutates only after `invokeTool` |
| Scheduler/Night caller | Night tick drives the state that the next observation reports |
| Persisted state | Field/herd/pond/lot/contract state, notices, ledger |
| Observation/alert | `alerts[]` with `id`, `severity` (default `'medium'` in `finalizeAlert`), `message`, `enablingTool`, `data`, `deadlineDay` where set; `deadlines[]` with `daysUntil`, `dueDay`, `dueYearIndex`, `enablingTool`, `severity`; `notices[]` with `enablingTool` but no severity (F-02) |
| Recovery action | `enablingTool` parsed by `parseToolReference` (supports `tool action:arg`), validated by `validateRegisteredToolReference`, and listed first in `visibleToolNames` |
| Buyer/disposal gate | Reads persisted state; never an alert flag |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav` |
| Exact source symbol | `observe.ts#buildObservation`, `enabling-tool-integrity.ts#parseToolReference`, `prompt.ts#visibleToolNames` |
| Evidence class | source-verified |

## Earliest actionable observation by damage class

| Damage class | Earliest disclosure | Severity | Deadline | Enabling tool resolves? |
|---|---|---|---|---|
| Contract/obligation due | `observation.deadlines` row on the build that first sees it in the 60-day horizon | escalates `low`→`medium`→`high` by `daysUntil` | structured `dueDay`/`daysUntil` | `schedule_delivery` / `get_contract_settlement` (validated) |
| Field carry-over / plow obligation | `environmentalReadinessAlerts` on the next crop year | `medium`/`high` | no structured deadline (F-06) | `start_work_order` / `get_field_status` |
| Herd heat window (broiler/feedlot) | `domainObservationAlerts` seeded forecast look-ahead (up to 3/5 days) | `medium`/`high` | text-only "in N day(s)" (F-06) | `manage_livestock` |
| Colostrum / withdrawal | `domainObservationAlerts` per herd | `high` for colostrum, default `medium` for withdrawal | none (F-06) | `give_colostrum` / `get_herd_status` |
| Fish outlet refusal | `fishOutletRefusalAlerts` | default `medium` | none | `get_food_safety_status` |
| Post-harvest / value-added / weed / pest | `postharvestAlerts`, `valueAddedAlerts` (7-day pending expiry with `deadlineDay`), `weedManagementAlerts`, `pestForecastAlerts` | mixed, several `high` | `deadlineDay` on value-added | validated enabling tools |
| Advance advisory / coincident warning | `alerts[].enablingTool` leads the 200-name slice; `advisoryProjection`/`forecast` are labeled advisory | by severity | `deadlineDay` where set | all validated against the live registry |

## Supporting checks

- `parseToolReference` extracts `tool action:arg`; `validateToolReference` returns `{ok:false, reason:'UNKNOWN_TOOL'|'EMPTY_REFERENCE'}` on mismatch and `finalizeAlert` drops only the reference, keeping the alert.
- `visibleToolNames` pushes alert enabling tools first (severity-ranked), then deadline tools, then notice tools, then herd-care tools, then expansion/information tools, before the tail.
- `selectPromptAlerts` dedupes by id with the highest-severity row winning and reports the duplicate count in `promptWindow.alertsDropped`.
- `buildDayPrompt` records `unobservableCriticalAlerts` (up to 8, `presentInPrompt:false`) when reduced observability removes a critical/high alert.

## Gaps logged

- **F-01 (Medium)** — `missing` level: alerts and deadlines are dropped silently; only total omitted records and `noticesShown` are published. High/critical omitted alerts are recorded only on the internal `PromptWindow`, not in the agent-visible observation.
- **F-02 (Medium)** — notices publish no severity; the severity band computed in `noticeEnablingTool` is discarded.
- **F-06 (Low)** — several progressive alerts lack a structured `deadlineDay`/`data`.
- **F-07 (Low)** — `get_notices` returns raw `state.notices` without the `enablingTool` mapping applied by the observation.
- **F-08 (Low)** — `get_observation({mode:'delta'})` omits the `observability` metadata, so a reduced-observability read can lose its missing-record note.
