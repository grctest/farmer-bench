# Stage 2: Trigger detection

Follow a weather/market/program/loss signal into a decision while the response window is open.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `get_events`, `get_weather_forecast`, `get_climate`, `manage_markets`, `get_observation`, `get_profit_levers`. |
| Schema | read-only plus market options. |
| Registration/availability | respective registries; phase-gated reads. |
| Handler | event lifecycle, forecasts, opportunities. |
| Engine mutation | none for reads. |
| Scheduler/Night caller | weather and events systems. |
| Persisted state/invariants | event state on `FarmState`. |
| Observation/alert | deadlines and enabling tools in observation. |
| Ledger/NAV | none. |
| Source symbol | `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`. |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: exact registered reads.
2. Registration: single.
3. Availability: phase-based.
4. Handler: derives from persisted event/weather state.
5. Engine mutation: none.
6. Night: events advance.
7. Invariants: validated.
8. Observation: discloses prerequisites and next tool.
9. Ledger: none.
10. Evidence: source-verified.

## Verdict

Fully functional in source for signal reads. Whether a signal arrives before its window closes is seed- and runtime-dependent and was not re-probed.
