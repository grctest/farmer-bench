# Gate 2 — Immediate and stateful

First damage changes persisted state and the observation reads that same truth. Evidence class: **source-verified**.

## Trace tuples

### O-WD withdrawal

| Field | Value |
|---|---|
| Public tool | `manage_livestock treat` |
| Handler | `registry-livestock-husbandry.ts` |
| Engine mutation | treatment row + per-head `withdrawalUntilDay` |
| Observation | herd detail `withdrawal` from `herdWithdrawalClocks`; alert enabling tool `manage_livestock action:treat` |
| Persisted state | `HerdState.treatments[]`, individuals |
| Recovery | wait; no tool shortens |
| Sale gate | `saleGateForHerd` / `livestockSaleGate` |
| Ledger / NAV | veterinary debit / cash credit |
| Exact symbol | `livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining` |

### O-FORCED forced window

| Field | Value |
|---|---|
| Handler | `src/farmbench/engine/scoring.ts#forcedWindowDeadline` |
| Engine mutation | none (read-only observability) |
| Observation | published in `buildObservation` (`observe.ts:3591`) as a deadline with severity `high` when a terminal reason exists |
| Persisted state | derived from finance counters and NAV; nothing written |
| Recovery | `sell_spot` (the advertised tool) and other sales |
| Exact symbol | `scoring.ts:1859-1906` |

### O-TRUNC truncation

| Field | Value |
|---|---|
| Handler | `providers/prompt.ts#buildDayPrompt` trim steps |
| Engine mutation | none |
| Observation window | `PromptWindow` reports `alertsDropped`, `criticalAlertsDropped`, `droppedCriticalAlertIds`, `droppedDeadlineAlertIds`, `droppedCriticalEnablingTools`, `unobservableCriticalAlerts`, `truncated` |
| Floor | `truncatePromptToFloor` re-injects critical alerts, enabling tools, nearest deadlines |
| Exact symbol | `prompt.ts:375-481, 689-943` |

### O-OBS observability transform

| Field | Value |
|---|---|
| Handler | `runner/observability.ts#applyObservability` |
| Engine mutation | none (pure copy) |
| Effects | `noisy`: scaled field/herd readings + ambiguous alert; `delayed`: current-day notices/postings/events withheld and active alerts filtered; `missing`: 20% of fields/herds/work orders/notices dropped with corrected counts |
| Disclosure | `observability.notes[]` |
| Exact symbol | `observability.ts:185-275` |

## Verdict

Gate 2 passes: each disclosure derives from persisted state and each transform is a pure copy with a disclosed report key.
