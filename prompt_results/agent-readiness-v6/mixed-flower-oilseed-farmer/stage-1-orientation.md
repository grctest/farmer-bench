# Stage 1 — Orientation

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `get_fields`, `get_field_status`, `get_variety_ranking`, `get_market_offers`, `get_observation` | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` |
| Reachable | Pass | read-only | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Executed | Pass | read handlers | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Effective | Pass | flower varieties served by `varietiesForCrop`/`rankVarieties` | `src/farmbench/engine/varieties.ts#varietiesForCrop`, `#rankVarieties`; `catalog/data/varieties/varieties.json:95-130` |
| Observable/recoverable | Pass | both price sets: florist/cull vs oil_crush/elevator | `src/farmbench/catalog/data/markets/markets.json:100-149` |
| Settled/durable | n/a | no mutation | — |
| Repeatable/economical | n/a | discovery | — |

## Trace
- **Tool/schema:** the five read tools.
- **Registration/availability:** single entries.
- **Handler:** read handlers.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** none.
- **Observation/alert:** flower enabling tools (`flower-enterprise.ts:697`).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/varieties.ts#varietiesForCrop`.

## Stage verdict
**Fully functional (source-verified).** An agent can distinguish a flower block (`cut_flowers`/`sunflower_flowers`) from an oilseed `sunflower` block, see both price sets, and discover the next enabling tool.
