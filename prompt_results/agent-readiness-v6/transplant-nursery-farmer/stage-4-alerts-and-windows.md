# Stage 4 — Alerts and windows (readiness/expiry with a next enabling tool)

**Stage verdict: fully functional** (all seven gates pass on current source).

Recorded frame as in [`README.md`](README.md). All claims **source-verified** unless marked **historical**.

## Complete trace

| Gate | Current reality | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | Alerts are published through two provider-visible read surfaces: `get_greenhouse_status` returns `transplantAlerts[]` (`id`, `message`, `severity`, `requires`, `enablingTool`) and `get_observation` returns `transplantView.alerts[]` with `deadlineDay` and `freshAsOfDay`. No standalone alert tool is required. | `src/farmbench/tools/registry/greenhouse.ts` (~269–275); `src/farmbench/engine/observe-views.ts#buildObservation` (~6014–6028) | source-verified |
| Reachable | `transplantAlerts(state)` reads live batch state and `state.clock`; no hidden gating. Read tools phase `*`; no active-domain prerequisite. | `src/farmbench/engine/transplants.ts#transplantAlerts` | source-verified |
| Executed | Filter includes batches within 3 days of readiness **or** below 90% health. For each batch it computes `expired = now > readyThrough`, `readyNow = now >= ready && !expired`, `healthConcern = health < 90`, then emits one deterministic alert. | `#transplantAlerts` (~567–586) | source-verified |
| Effective | Alert text and routing are mutually exclusive and correct: expired → "past its planting window; call raise_transplants" with `requires`/`enablingTool: 'raise_transplants'`; health concern not ready → `manage_greenhouse action=climate`; ready → "ready for N more day(s); call plant_transplants" with `plant_transplants`; otherwise `manage_greenhouse action=status`. Severity: high if expired or health < 60, medium if health < 90, low otherwise. | `#transplantAlerts` (~586–612) | source-verified |
| Observable/recoverable | `get_observation` adds `deadlineDay` (absolute ready-through day) and `freshAsOfDay` (current day) to each alert, capped at 8, so an agent can see how much window remains. The card also publishes per-batch `daysToReady`, `windowDaysRemaining`, `readyNow`, `nightMinC`, `frostRequiresOverride` and a 6-night `windowForecast`. | `observe-views.ts` (~5962–5983, ~6014–6028); `src/farmbench/engine/transplants.ts#TRANSPLANT_WINDOW_FORECAST_DAYS`, `#transplantNightForecast` | source-verified |
| Missed window non-destructive | `useTransplantBatch` refuses late batches with `TRANSPLANT_EXPIRED` + `enablingTool: 'raise_transplants'` and returns unchanged state. `raiseTransplants` prunes already-expired batches from the persisted list when a new batch is raised, while sequence/high-water marks prevent id reuse. | `#useTransplantBatch` (~460–466); `#raiseTransplants` (`existing` filter, `nextSequenceAfter`) | source-verified |
| Settled/durable | Alerts are derived reads (no ledger/NAV write). Per the prompt's guardrail ("a notice without a live caller is not an implemented loop"), these notices **have** live callers. Invariant bounds keep `readyDay`/`readyThrough*` and health well-formed. | `invariants-extra.ts` (~176–196) | source-verified |

## Evidence matrix

| Claim | Evidence class | Source | Verdict |
|---|---|---|---|
| Alerts have provider-visible callers | source-verified | greenhouse status + `buildObservation` | Pass |
| Readiness and expiry disclosed with next enabling tool | source-verified | `#transplantAlerts` message/requires/enablingTool | Pass |
| Health concern surfaced with enabling tool | source-verified | `#transplantAlerts` severity + routing | Pass |
| Missed window fails non-destructively | source-verified | `#useTransplantBatch` `TRANSPLANT_EXPIRED`; `#raiseTransplants` pruning | Pass |
| Deadline observable | source-verified | `observe-views.ts` `deadlineDay`, `freshAsOfDay` | Pass |

## Notes

- The UX reports (`frontend_reports/102-transplant-nursery-farmer/report.md`, `gameplay_ux_reports/...`) claim no batch surface and no alerts view. Those are **historical**, predate `transplantView`/`transplantAlerts` wiring, and are outside this audit's agentic-operations scope. The current source publishes both through `get_observation` and `get_greenhouse_status`.
- This stage is unaffected by `F102-03`: the refusal is at planting, not at alert publication. An agent would see a correct "ready ... call plant_transplants" alert and then receive the population-floor `VALIDATION_ERROR` on acting — a discoverability friction that amplifies `F102-03` but is not a separate alert bug.
