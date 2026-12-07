# Stage 1 — Orientation (see cheap seed and next enabling tool)

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `get_input_market`, `get_field_status`, `get_profit_levers`, `get_observation` registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Reachable | Pass | read-only, always available | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Executed | Pass | pure read handlers | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Effective | Pass | flower seed population/cost exposed from catalog | `src/farmbench/catalog/seed-populations.ts:168-176` |
| Observable/recoverable | Pass | observation lists `hold_flowers`, `sell_direct` | `src/farmbench/engine/flower-enterprise.ts:697` |
| Settled/durable | n/a | no mutation | — |
| Repeatable/economical | n/a | discovery | — |

## Trace
- **Tool/schema:** the four read tools.
- **Registration/availability:** single registry entries.
- **Handler:** read handlers.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** none.
- **Observation/alert:** flower enabling-tool view.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation`.

## Stage verdict
**Fully functional (source-verified).** Cheapest seed, stand state and enabling tools are discoverable before purchase.
