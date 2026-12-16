# Stage 1 - Orientation

Goal: covered acres, climate/humidity, sticky counts, disease factor, transplant alerts, line capacity and enabling tools.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_protected_structure_status`, `manage_greenhouse action=status`, `get_field_status`, `get_postharvest_status`, `get_observation` | committed-artifact |
| Reachable | pass | reads phase `'*'`; no structure required for a status read | committed-artifact |
| Executed | pass | `greenhouseDiseaseFactor` is projected with sticky counts on `manage_greenhouse action=status` (resolved GRH-03) | committed-artifact |
| Effective | pass | disease factor derives from persisted climate and sticky observations | committed-artifact |
| Observable / recoverable | pass | `transplantAlerts` published by `tools/registry/greenhouse.ts` (resolved GRH-05) | committed-artifact |
| Settled / durable | n/a | read-only | - |

## Trace

- Tools: `get_protected_structure_status`, `manage_greenhouse status`, `get_field_status`, `get_postharvest_status`, `get_observation`.
- Owner symbols: `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor`, `#greenhouseDiseaseFactorForDay`.

## Findings

None.
