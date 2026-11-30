# Stage 1 — Plan and monitor

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`record_farm_plan`, `get_farm_plan_variance`, `get_profit_levers`, `get_climate`, `get_weather_forecast`, `manage_markets`, `get_events`, `get_observation`; verify actual actions, dated information, deadlines and enabling tools.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools registered once; `manage_markets` exposes real actions. | `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries`; `registry/markets.ts#marketsToolEntries` | source-verified | Pass |
| Reachable | Information tools available across phases; plan/levers gated on active domains. | `registry.ts#availableToolsForState` / `#providerVisibleTools` | source-verified | Pass |
| Executed | Handlers persist plan records and project state through dispatcher validation. | `src/farmbench/engine/farm-plan.ts#recordFarmPlan` / `#farmPlanVariance`; `dispatcher.ts#invokeTool` | source-verified | Pass |
| Effective | Variance derives from persisted plan vs outcome; opportunities require state prerequisites. | `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` | source-verified | Pass |
| Observable / recoverable | Bounded observation after each pivot; deadline alerts carry enabling tools. | `src/farmbench/engine/observe.ts#buildObservation`; `observe-alerts.ts` | source-verified | Pass |
| Settled / durable | Plan record persists; no cash effect at filing. | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Pass |
| Repeatable / economical | Plan amendments structurally available; profitability not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** eight named tools; `manage_markets` actions `enable`/`calendar`/`bid`/`weight`.
- **Registration / availability predicate:** one entry each; information reads phase `'*'`.
- **Handler:** plan/info handlers persist or project state.
- **Engine mutation:** plan record appended; no cash mutation.
- **Scheduler / Night caller:** none for reads.
- **Persisted state / invariants:** plan state validated by `assertFarmPlanState`.
- **Observation / alert:** dated notices and opportunities with enabling tools.
- **Ledger / NAV / settlement:** none.

## Positive path

File a whole-farm plan, read variance, climate, forecast, market actions, events and observation before any pivot.

## Negative / guard path

Malformed plan or unknown market action returns a typed rejection without state mutation.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`. Historical stage analysis above is retained; no runtime probe was run.
