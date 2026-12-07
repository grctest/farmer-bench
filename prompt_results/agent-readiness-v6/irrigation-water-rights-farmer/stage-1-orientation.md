# Stage 1 — Orientation

Tools: `get_water_status`, `get_field_status`, `get_weather_forecast`, `get_climate`, `get_upcoming_obligations`. Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Read tools registered (water domain included in registry) | source-verified | `src/farmbench/tools/registry.ts`; `src/farmbench/tools/registry/water.ts#waterToolEntries` |
| Reachable | Phase-free reads; no prerequisite | source-verified | `registry.ts#availableToolsForState` |
| Executed | Projections only; `fieldWaterBudgetView` computes without mutation | source-verified | `src/farmbench/engine/water-rights.ts#fieldWaterBudgetView:2026` |
| Effective | Rights, wells, annual use, drought flow, stage windows, energy cost and payable wall are visible | source-verified (design) | `lat.md/land-water.md`; `water-rights.ts#fieldWaterBudgetView` |
| Observable/recoverable | Obligations list deadlines and next enabling tools | source-verified | `observe-alerts.ts#namedDeadlines` |
| Settled/durable | N/A (read-only) | — | — |
| Repeatable/economical | N/A | — | — |

## Trace

- **Tool/schema:** read-only.
- **Registration/availability:** `*`.
- **Handler:** observation builders.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** none.
- **Observation/alert:** this stage is the discovery surface.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/water-rights.ts#fieldWaterBudgetView`, `src/farmbench/engine/observe.ts#buildObservation`.

## Verdict

Fully functional as discovery.
