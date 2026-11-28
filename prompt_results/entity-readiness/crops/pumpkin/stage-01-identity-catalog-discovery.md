# Stage 1: Identity, catalog and discovery

**Crop**: Pumpkins (`pumpkin`). **Stage verdict**: Fully functional. **Persona**: Fixed seed `farmbench-crop-audit-pumpkin`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| Catalog id/name and 1.5 lb/ac load | `catalog/crops.ts#loadCropCatalog; schemas.ts#CROP_IDS; seed-populations.ts#seedPopulationForCrop` | source-verified | confirmed |
| Strongest pollination effect implemented under the 'strong' flag | `crops/pumpkin.json#pollination_effect='strong'; bees.ts#POLLINATION_EFFECT_SENSITIVITY.strong,#CROP_POLLINATION.pumpkin` | source-verified | confirmed (prompt flag drift) |
| CONTRACT_GATED_CROPS membership and day-160 deadline published | `timing-curves.ts#CONTRACT_GATED_CROPS,#FINAL_PLANTING_DAYS.pumpkin` | source-verified | confirmed |
| Produce profile modelled as fruit, not grain | `grain-handling.json (pumpkin handling_class='produce', 80-85% moisture, null test weight)` | source-verified | confirmed |
| fresh_pumpkin programme resolves | `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | source-verified | confirmed |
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

Identity and the fruit profile are present; the catalog uses 'strong' rather than the prompt's fs25_boosted, but the strongest response is live.
