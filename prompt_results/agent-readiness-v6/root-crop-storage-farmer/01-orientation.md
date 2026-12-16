# Stage 1 - Orientation

Config: seed 1 (no run executed), `realism_v1`, `standard` opening, 365 days / 1,460 ticks.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Each read is one registry entry in a phase-`*` domain group. |
| Reachable | Pass | Phase `*`, no state prerequisite in source. |
| Executed | Pass (source) | Handlers exist and are registered; no runtime probe. |
| Effective | Pass (source) | Reads project persisted field/soil/weather state. |
| Observable/recoverable | Pass | These are the observation surface itself. |
| Settled/durable | n/a | Read-only. |
| Repeatable/economical | Not established | No run. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Field status is provider-visible at order 1.5, phase `*` | `src/farmbench/tools/registry/observability.ts#getFieldStatus` | SV |
| Soil status read is registered | `src/farmbench/tools/registry/observability.ts` (`get_soil_status`, line 2295) | SV |
| Crop guide publishes stages/aliases | `src/farmbench/tools/registry/observability.ts#getCropGuide` | SV |
| Weather forecast is a registered read | `src/farmbench/tools/registry/observe.ts` (`get_weather_forecast`, line 500) | SV |
| Profit levers read is registered and validated | `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` | SV |

## Trace

- Tools/schema: `get_field_status`, `get_soil_status`, `get_crop_guide`, `get_weather_forecast`, `get_profit_levers`; all read-only.
- Availability: phase `*`; no domain gate observed for these reads.
- Handler/engine mutation: none (projections over state).
- Scheduler/Night caller: none.
- Persisted state/invariants: reads `FieldState`, soil and weather truth; no writes.
- Observation/alert: the reads are the agent-facing observation surface.
- Ledger/NAV: none.
- Rejection/recovery: unknown ids are rejected by the shared handlers; no destructive path.

## Notes

Root-specific facts an agent can discover: `get_field_status` carries stage/GDD and per-field trafficability; `get_soil_status` reports soil pools; `get_crop_guide` publishes potato/sugar-beet prose stages. No runtime output was inspected, so the exact field names are source-derived only.
