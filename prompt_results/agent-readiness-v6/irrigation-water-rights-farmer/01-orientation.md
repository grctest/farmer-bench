# Stage 1 - Orientation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_water_status`, `get_field_status`, `get_weather_forecast`, `get_climate`, `get_upcoming_obligations` registered |
| Reachable | Pass - all phase `*` reads |
| Executed | Pass (source) |
| Effective | Pass (source) - reads project persisted rights, wells and weather |
| Observable/recoverable | Pass - next rejection code and watermark advisory |
| Settled/durable | n/a - read-only |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Field water service block is projected from engine fields | `src/farmbench/engine/observe.ts#FieldWaterServiceObservation` | SV |
| Water budget view publishes rights/used/well/window advice | `src/farmbench/engine/water-rights.ts#fieldWaterBudgetView` | SV |
| Next rejection code comes from a 1 mm feasibility probe | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`; `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` | SV |
| Rejection code sentences exist for every code | `src/farmbench/engine/observe-alerts.ts#WATER_REJECTION_SENTENCES` | SV |
| Climate read is registered | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` | SV |

## Trace

- Tools: read-only, phase `*`.
- Availability: no prerequisite.
- Handler/engine mutation: none.
- Scheduler/Night: none.
- Persisted state: `WaterState`, field soil, clock.
- Observation: `Observation.fields[].waterService`.
- Ledger/NAV: none.
- Rejection/recovery: unknown ids rejected.

## Notes

The readout is advisory; it never opens a water tool or writes state.
