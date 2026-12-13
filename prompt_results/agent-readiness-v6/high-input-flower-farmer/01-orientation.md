# Stage 1 - Orientation

Persona: high-input premium flower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Protected-structure status read | source-verified | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`; `src/farmbench/engine/protected-cultivation.ts#PROTECTED_STRUCTURES` | Registered with the expansion group; structure profiles published |
| Climate read | source-verified | `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` (`manage_greenhouse` status) | Present |
| Field status / observation / profit levers | source-verified | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` | Present |
| Covered acres, crop compatibility visible | source-verified | `src/farmbench/engine/protected-cultivation.ts#protectedStructureStatus` (status helper) | Structure records carry kind, acres, condition |
| Bloom alerts are visible | source-verified | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts`, `src/farmbench/engine/bees.ts#apiaryBloomActive` | Bloom/hive alerts published |
| Next enabling tool disclosed | source-visible | `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` rejection paths | Tool rejections name the enabling action |

## Trace

- Public tool/action + schema: `get_protected_structure_status`-family read, `manage_greenhouse` action `status`, `get_field_status`, `get_observation`, `get_profit_levers`.
- Registration/availability: single entries in their domain arrays; `availableToolsForState` applies phase/domain gates.
- Handler: read-only projections; no mutation.
- Engine mutation: none. Scheduler/Night: n/a.
- Persisted state/invariants: reads structures, greenhouse seam, fields.
- Observation/alert: `buildObservation` + `domainObservationAlerts`.
- Ledger/NAV: none (read only). Repeatability: idempotent.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: read-only. Effective: yes. Observable: yes. Settled: n/a. Repeatable: yes.

Stage verdict: fully functional for orientation (source-verified).
