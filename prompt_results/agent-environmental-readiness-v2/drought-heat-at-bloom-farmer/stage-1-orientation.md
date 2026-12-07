# Stage 1 — Orientation

Can the agent see the climate regime, drought state, and heat forecasts before committing hives?

Verdict: **Functional** for observation. Evidence class: source-verified.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | Exposed | `get_climate` / `get_extreme_outlook` (events) and `get_apiary_quality`. |
| Registration/availability | Reachable | `src/farmbench/tools/registry/events.ts:100-160`. |
| Handler | Live | Climate regime readout in `src/farmbench/engine/observe-views.ts:2877-2887`; heat-dome outlook `:1771-1772`. |
| Engine mutation | N/A (read) | — |
| Scheduler/Night caller | N/A | — |
| Persisted state/invariants | N/A | Reads `state.climate`. |
| Observation/alert | Live | `forageIndex` with `droughtSeverity` (`src/farmbench/engine/observe-views.ts:2801-2814`); heat trigger band `:1771`. |
| Ledger/NAV | N/A | — |

## Per-stage trace

- Climate regime is observable: `regimeId`, `kind`, `severity`, `endsYearIndex`, `endsDay` (`src/farmbench/engine/observe-views.ts:2877-2887`).
- Heat outlook publishes `triggerTempC`, `requiredHotDays`, `hotDayStreak`, `annualProbability`, `pollinationLossPerDayPct` (`src/farmbench/tools/registry/events.ts:136-155`).
- The apiary view publishes a weather-aware `forageIndex` that already includes drought desiccation (`src/farmbench/engine/observe-views.ts:2801-2814`; `src/farmbench/engine/apiary-quality.ts:398-448`).

## Gap

- The agent can observe the regime but cannot choose it (stage 2).
