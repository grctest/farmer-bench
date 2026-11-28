# Stage 1: Identity, catalog and discovery

**Crop**: Sunflowers (`sunflower`). **Stage verdict**: Fully functional. **Persona**: Fixed seed `farmbench-crop-audit-sunflower`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| Catalog id/name and 22,000 seeds/ac load | `catalog/crops.ts#loadCropCatalog; schemas.ts#CROP_IDS; seed-populations.ts#seedPopulationForCrop` | source-verified | confirmed |
| GDD 6.7/38/1200, day-165, 2,200 lb/ac at 25¢/lb | `crops/sunflower.json; timing-curves.ts#FINAL_PLANTING_DAYS` | source-verified | confirmed |
| Yield/price stored and settled in pounds, not bushels | `crops/sunflower.json#yield_ceiling,#base_price; market-sale-paths.ts#settledLotPriceCents` | source-verified | confirmed |
| sunflower_oil programme and fs25_boosted flag discoverable | `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS; bees.ts#POLLINATION_EFFECT_SENSITIVITY` | source-verified | confirmed |
| Public tool surface: TOOL_REGISTRY -> providerVisibleTools/exportToolSchemas -> availableToolsForState -> validateToolArgs/normalizeToolArgKeys -> invokeTool | `src/farmbench/tools/registry.ts#TOOL_REGISTRY,#providerVisibleTools,#exportToolSchemas,#availableToolsForState,#validateToolArgs,#normalizeToolArgKeys,#invokeTool` | source-verified | confirmed |
| Observation / alerts / next enabling tool | `src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/observe-views.ts#buildObservationTail` | source-verified | confirmed |
| Ledger, NAV, invariants and tick durability | `src/farmbench/engine/tick.ts#runTick; ledger.ts#postLedgerEntry; scoring.ts#scoreFarmRun; state/invariants.ts#assertStateInvariants` | source-verified | confirmed |

## Complete trace

| Gate | Status | Notes |
|---|---|---|
| Exposed | source-verified | registry entry, phase/domain, provider visibility and schema checked against current source; runtime not re-probed |
| Reachable | source-verified | availability predicate, phase locks, capacity, inventory and cash gating checked at source; runtime not re-probed |
| Executed | source-verified | handler -> engine mutation -> scheduler/Night caller checked at source; runtime not re-probed |
| Effective | source-verified | persisted variable and dependent reads checked; caller-supplied economics rejected in settlement |
| Observable and recoverable | source-verified | observation, alerts, next tool and rejection paths checked at source |
| Settled and durable | source-verified | ledger/NAV/invariants checked at source; tick/year-boundary behaviour not runtime-probed |
| Repeatable and economical | not verifiable | second-cycle and 365-day profitability are not established without an authorised playthrough |

### Tool / action and availability

- Public action surface: `TOOL_REGISTRY` -> `providerVisibleTools`/`exportToolSchemas` -> `availableToolsForState` -> `validateToolArgs`/`normalizeToolArgKeys` -> `invokeTool` (`src/farmbench/tools/registry.ts`).
- Persisted truth: field/stand state, lots, cash/ledger and invariants are read by dependent tools rather than caller labels.

## Stage conclusion

Identity is fully present in pounds and the unit convention survives settlement.
