# Stage 2 — Trigger detection

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source** (F15-03 re-verified fixed).

## Scope

Follow a weather, market, program or loss signal into a decision while the relevant window is open; forecast confidence, event lifecycle and rejection recovery.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Climate/forecast/events/markets tools registered once with dated fields. | `src/farmbench/tools/registry/events.ts#eventsToolEntries`; `registry/info-events.ts` | source-verified | Pass |
| Reachable | Information reads available across phases; no hidden state required. | `registry.ts#availableToolsForState` | source-verified | Pass |
| Executed | Event lifecycle and forecast projections read persisted state through the dispatcher. | `src/farmbench/engine/events.ts`; `engine/weather.ts` | source-verified | Pass |
| Effective | Alerts derive from active events filtered by tick, not caller-supplied onset. | `src/farmbench/engine/observe-views.ts`; `observe-alerts.ts` | source-verified | Pass |
| Observable / recoverable | Notices include deadlines and enabling tools; `expiresAtTick` present (F15-03 fixed). | `observe-alerts.ts#buildObservationTail` | source-verified | Pass |
| Settled / durable | Read-only; no settlement. | README.md | committed-artifact | Pass |
| Repeatable / economical | Repeated reads stable; profitability not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `get_climate`, `get_weather_forecast`, `get_events`, `manage_markets`, `get_observation`.
- **Registration / availability predicate:** across phases; events filtered by current tick.
- **Handler:** read-only projections.
- **Engine mutation:** none.
- **Scheduler / Night caller:** events advance in canonical tick.
- **Persisted state / invariants:** event records persist.
- **Observation / alert:** dated alerts with enabling tools.
- **Ledger / NAV / settlement:** none.

## Positive path

Read an event alert before its deadline and pivot while the planting/insurance/lease window is open.

## Negative / guard path

Expired events are filtered from active alerts; no stale trigger drives a decision.

## Findings raised in this stage

None (F15-03 re-verified fixed). See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`. Historical stage analysis above is retained; no runtime probe was run.
