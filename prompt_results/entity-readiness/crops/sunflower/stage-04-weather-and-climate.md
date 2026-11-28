# Stage 4: Weather and climate - good and bad

**Crop**: Sunflowers (`sunflower`). **Stage verdict**: Partially functional. **Persona**: Fixed seed `farmbench-crop-audit-sunflower`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| 6.7/38 C ceiling and 1,200 GDD published | `phenology.ts#gddForDay,#predictedFloweringDayFor; timing-curves.ts#floweringHeatYieldFactor` | source-verified | confirmed |
| fs25_boosted hive density and weather reach seed set | `bees.ts#POLLINATION_EFFECT_SENSITIVITY,#CROP_POLLINATION,#canonicalPollinationFactor; agronomy-field-weather.ts; crop-completion.ts#harvestCompletion` | source-verified | confirmed |
| Bee-adjacent spray hazard modelled | `crop-quality.ts#beeHazardYieldFactor; apiary-quality.ts` | source-verified | confirmed |
| No sunflower Ky entry means no ET-deficit drought overlay | `yield.ts#WATER_STRESS_KY (no sunflower key); waterStressCropIdFor('sunflower')->undefined` | source-verified | finding F-SUN-02 |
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

Pollination is genuinely consequential, but the drought overlay for this oilseed is absent.
