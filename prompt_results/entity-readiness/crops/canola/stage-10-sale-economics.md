# Stage 10: Sale economics by quality grade

**Crop**: Canola/rapeseed (spring type) (`canola`). **Stage verdict**: Partially functional. **Persona**: Fixed seed `farmbench-crop-audit-canola`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| settledLotPriceCents/GRADE_DISCOUNTS/buildSettlementTicket at every outlet | `market-sale-paths.ts#settledLotPriceCents; grade-discounts.ts#GRADE_DISCOUNTS; elevator.ts#buildSettlementTicket` | source-verified | confirmed |
| 1,050¢/bu settles from persisted truth with no caller override | `crops/canola.json; market-sale-paths.ts#settledLotPriceCents` | source-verified | confirmed |
| canola_oil identity/oil-quality gates checked before premium | `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | source-verified | confirmed |
| No phantom legume credit inflates economics | `crop-nutrients.ts#legumeCreditFactor; crop-quality.ts#rotationQualityCreditEligibleSuccessor` | source-verified | confirmed |
| Oilseed grade ceiling uses grain default, mispricing wet lots | `crop-quality.ts#grainMoistureBandsForCrop (grain-only filter)` | source-verified | finding F-CAN-03 |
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

Settlement is caller-safe and the absent legume credit holds; the oilseed grade ceiling is the remaining defect.
