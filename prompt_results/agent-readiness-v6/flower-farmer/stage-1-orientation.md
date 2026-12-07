# Stage 1 — Orientation (discovery before buying seed)

Setup: seed 42 · current ruleset · opening scenario "standard diversified farm" · horizon 365 days · runtime **not re-probed** (no dispatcher probe authorized).

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `get_field_status`, `get_crop_guide`, `get_inventory`, `get_profit_levers`, `get_observation` are provider-visible registry entries | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools` |
| Reachable | Pass | read-only tools, no phase/cash prerequisite | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Executed | Pass | handlers are pure reads | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Effective | Pass | flower crop ids, bunch unit and grades are catalog/contract truth the guide reads | `src/farmbench/catalog/schemas.ts#FLOWER_CROP_IDS`, `src/farmbench/engine/flower-contract.ts#FLOWER_SALE_UNIT` |
| Observable/recoverable | Pass | observation surfaces enabling tools incl. `hold_flowers` | `src/farmbench/engine/observe-views-slices.ts:221`, `src/farmbench/tools/registry/observability.ts:319` |
| Settled/durable | n/a | no state mutation | — |
| Repeatable/economical | n/a | discovery only | — |

## Trace
- **Tool/schema:** the five read tools; `get_crop_guide` resolves the canonical catalog by crop id.
- **Registration/availability:** single registry entries, no shadow registration observed.
- **Handler:** dispatcher routes to read handlers; no mutation.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** none.
- **Observation/alert:** `buildObservation` and `domainObservationAlerts` publish flower enabling tools (`hold_flowers`, `sell_direct`) per `src/farmbench/engine/flower-enterprise.ts:697`.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation`.

## Stage verdict
**Fully functional (source-verified).** An agent can discover a flower crop id, the `bunch` sale unit, the cooler asset and the florist channel before buying seed. Catalog magnitudes are provisional, which is an economic caveat, not a technical one.
