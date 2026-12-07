# Stage 1 — Orientation

Read-only discovery tools: `get_field_status`, `get_soil_status`, `get_crop_guide`, `get_weather_forecast`, `get_profit_levers`. Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Projection read tools exported through the registry; field status projects weed/resistance/carryover alerts | source-verified | `src/farmbench/tools/registry/observability.ts`, `src/farmbench/engine/observe-views.ts`; `lat.md/crops.md` |
| Reachable | `availableToolsForState` read tools are phase-free (`*`); no inventory/cash prerequisite | source-verified | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Executed | Pure projections; no mutation | source-verified | `src/farmbench/engine/observe.ts#buildObservation` |
| Effective | `get_field_status` exposes planting-window, rotation, storage and root-lot outlook fields | source-verified | `src/farmbench/engine/observe-views.ts`; `lat.md/crop-operations.md` |
| Observable/recoverable | Advisory only; explicitly marked advisory where forecasts are assumed-rate | source-verified | `lat.md/crops.md` (predicted flowering marked advisory) |
| Settled/durable | N/A (read-only) | — | — |
| Repeatable/economical | N/A (read-only) | — | — |

## Trace

- **Tool/schema:** read-only tools; no caller economics.
- **Registration/availability:** all `*` phase; provider-visible through the registry.
- **Handler:** observation builders in `engine/observe*.ts`; no engine mutation.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** none written.
- **Observation/alert:** this stage *is* the observation surface; alerts name enabling tools.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts`.

## Verdict

Fully functional as a discovery stage. It cannot establish persona economics, and per the brief reference guidance is not proof of this farm's profitability.
