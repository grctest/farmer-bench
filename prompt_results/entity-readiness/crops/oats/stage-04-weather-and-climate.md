# Stage 4: Weather and climate - good and bad

**Crop**: Oats (`oats`). **Stage verdict**: Partially functional. **Persona**: Fixed seed `farmbench-crop-audit-oats`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| 4.4/29 C, no vernalization, flowering date published | `phenology.ts#gddForDay,#predictedFloweringDayFor,#vernalizationProgress` | source-verified | confirmed |
| small_grain Ky consumed at boot-anthesis | `yield.ts#WATER_STRESS_KY,#waterStressStageFor,#etDeficitYieldFactor` | source-verified | confirmed |
| Crusting/waterlogging/heat/frost/hail/disease live | `timing-curves.ts#crustingEmergenceLossFraction; yield.ts#floweringHeatYieldFactor,#frostStressFactor; crop-quality.ts#diseaseSeverityYieldFactor` | source-verified | confirmed |
| Mould/high-airflow note drives storage quality | `drying.ts#siloHeatingRisk,#mycotoxinRiskIndex; grain-handling.json` | source-verified | confirmed |
| Named advisory helpers have no production caller | `yield.ts#waterStressFactor; timing-curves.ts#lodgingLossFactor (only validity reference)` | source-verified | finding F-OAT-04 |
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

Weather biology is live through the Ky/ET path and moisture-driven storage risk; two directly named helpers remain advisory.
