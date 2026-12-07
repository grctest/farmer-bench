# Stage 1 — Orientation

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `get_protected_structure_status`, `get_climate`, `get_field_status`, `get_observation`, `get_profit_levers` registered | `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` |
| Reachable | Pass | read-only | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Executed | Pass | read handlers | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Effective | Partial | structure/climate readouts are crop-agnostic; no flower compatibility field | `src/farmbench/engine/protected-cultivation.ts`, `src/farmbench/engine/greenhouse-climate.ts` |
| Observable/recoverable | Pass | observation lists flower enabling tools | `src/farmbench/engine/flower-enterprise.ts:697` |
| Settled/durable | n/a | no mutation | — |
| Repeatable/economical | n/a | discovery | — |

## Trace
- **Tool/schema:** the five read tools.
- **Registration/availability:** single entries.
- **Handler:** read handlers.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** none.
- **Observation/alert:** flower enabling-tool view.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation`.

## Stage verdict
**Fully functional (source-verified).** Covered acres, climate, crop compatibility and enabling tools are discoverable before committing capital, though compatibility is generic rather than flower-typed.
