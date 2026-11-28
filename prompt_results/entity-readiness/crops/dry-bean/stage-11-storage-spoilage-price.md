# Stage 11: Storage - ideal conditions, rot by condition, spoilage-to-price

**Crop**: Dry beans (`dry_bean`). **Stage verdict**: Fully functional. **Persona**: Fixed seed `farmbench-crop-audit-dry-bean`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| 15% safe band, 35 C drying-air ceiling WITH LIVE ENFORCEMENT and heat-damage grade | `drying.ts#safeStorageMoisture,#estimateDrying,#MAX_DRYING_AIR_TEMP_C,#heatDamageShare,#dryingHeatDamageApplies; tools/registry/storage.ts` | source-verified | confirmed (F-BEAN-01 now fixed) |
| Night shrink/spoilage/heating/mixing/wet-holding and capacity run | `drying.ts#grainNightShrinkLoss; storage-logistics.ts#binSpoilageLossBu,#siloHeatingRisk,#binMixingSpoilageShare,#advanceWetHoldingClocks,#storageCapacityAvailable; market-system.ts` | source-verified | confirmed |
| Storage-sensitive branch accelerates rot and feeds price | `crop-quality.ts#advanceStoredCropQuality; drying.ts#mycotoxinRiskIndex; market-sale-paths.ts#settledLotPriceCents` | source-verified | confirmed |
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

Storage rot and the 35 C ceiling are now fully enforced; the previously reported ceiling gap is resolved.
