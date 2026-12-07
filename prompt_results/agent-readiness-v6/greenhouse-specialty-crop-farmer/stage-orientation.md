# Stage 1 — Orientation

Tools: `get_protected_structure_status`, `manage_greenhouse status`, `get_field_status`, `get_postharvest_status`, `get_observation`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `greenhouseToolEntries` (`tools/registry/greenhouse.ts:40`) |
| Reachable | PASS | Read-only |
| Executed | PASS (source) | `manage_greenhouse status` handler |
| Effective | PASS | `greenhouseDiseaseFactor` (`engine/greenhouse-climate.ts:215`) projects sticky counts (GRH-03 resolved) |
| Observable | PASS | `transplantAlerts` published by `tools/registry/greenhouse.ts` (GRH-05 resolved) |
| Settled/durable | PASS | Read-only |
| Repeatable/economical | N/A | Orientation |

## Trace
- Tool/schema: status actions.
- Registration/availability: `greenhouseToolEntries`.
- Handler: status branch.
- Engine mutation: none.
- Scheduler/Night caller: `advanceGreenhouseNight` (`greenhouse-climate.ts:390`).
- Persisted state/invariants: `assertGreenhouseState` (`state/invariants-extra.ts:1002`).
- Observation/alert: sticky counts, disease factor, transplant alerts.
- Ledger/NAV: none.
- Evidence class: source-verified.
