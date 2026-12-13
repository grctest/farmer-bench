# Stage 1 - Orientation

Goal: `get_intercrop_status`, `get_field_status`, `get_herd_status`; read companion identity/age, standing forage, grazing history, rest, parasite load, termination eligibility, herd feed reserves and field nutrients; alerts must name `plant_intercrop`, `graze_cover_crop` or `terminate_intercrop`.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Public surface | Handler / engine | Truth read | Class |
|---|---|---|---|---|
| Intercrop status | `get_intercrop_status` | `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries` order 154, phase `*`, readOnly (`:132-192`) | per field: companion, age, forage, N credit, rest days, parasite load, termination eligibility, quality factor (`:142-190`) | source-verified |
| Alerts count only | same | `alerts: intercropAlerts(state).length` (`:188`) - the rows are not returned (F-60-04) | count | source-verified |
| Alert publication | observation | `src/farmbench/engine/observe-views.ts:4511` spreads `intercropAlerts` | rows with enabling tools | source-verified |
| Alert enabling tools | engine | `intercropAlerts` (`src/farmbench/engine/intercropping.ts:526-568`): `terminate_intercrop`, `get_intercrop_status`, `buy_livestock` | actionable | source-verified |
| Cover-ready alert | observation | `src/farmbench/engine/observe-alerts.ts:1907`, mapped at `:4018` with `terminate_intercrop` (M-60-1 resolved) | persisted stand state | source-verified |
| Field status | `get_field_status` | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` | soil, nutrients, stand, companion effect | source-verified |
| Herd status | `get_herd_status` | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (order 130) | feed reserve kg/value, manure, health | source-verified |
| Rest days | status | computed from the last grazing record with year-aware ordinals (`intercropping.ts:155-161`) | persisted history | source-verified |

## Trace

Read tools -> persisted `FieldState.intercrop`/`forageKgHa`/`coverGrazingPaddock` and `HerdState` reserves -> views. Alerts are produced once in the engine and published through observation; the status tool shows only their count.

## Verdict

Functional (source-verified).
