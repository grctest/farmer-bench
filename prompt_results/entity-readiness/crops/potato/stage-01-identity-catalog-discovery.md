# Stage 1: Identity, catalog and discovery

**Crop**: Potatoes (`potato`). **Stage verdict**: Fully functional. **Persona**: Fixed seed `farmbench-crop-audit-potato`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| Catalog id/name, 2,200 lb/ac seed pieces and null stand load | `catalog/crops.ts#loadCropCatalog; schemas.ts#CROP_IDS; seed-populations.ts#seedPopulationForCrop; crops/potato.json` | source-verified | confirmed |
| root_crop/row_crop/pollination_dependent, CONTRACT_GATED_CROPS and SPECIALTY_CROP_IDS memberships live | `catalog/crops.ts#SPECIALTY_CROP_IDS; timing-curves.ts#CONTRACT_GATED_CROPS; bees.ts#CROP_POLLINATION.potato` | source-verified | confirmed |
| Tuber profile with cure/holding and day-140 deadline | `grain-handling.json (potato root, cure 10-15 C / 95% RH 10-14 days); timing-curves.ts#FINAL_PLANTING_DAYS.potato` | source-verified | confirmed |
| ware_potato programme resolves | `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | source-verified | confirmed |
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

Identity and the tuber profile are present; fs25_boosted pollination is live but agronomically vestigial for a tuber crop (F-POT-03).
