# Stage 10: Sale economics by quality grade

**Crop**: Barley (spring type) (`barley`). **Stage verdict**: Fully functional. **Persona**: Fixed seed `farmbench-crop-audit-barley`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| GRADE_DISCOUNTS/settledLotPriceCents/buildSettlementTicket at every outlet | `grade-discounts.ts#GRADE_DISCOUNTS; market-sale-paths.ts#settledLotPriceCents,#MALTING_PREMIUM_CENTS_PER_BU; elevator.ts#buildSettlementTicket` | source-verified | confirmed |
| Feed or wetter lot earns less than malting; buyer cannot supply a price | `market-sale-paths.ts#settledLotPriceCents; grade-discounts.ts (feed 0.12)` | source-verified | confirmed |
| contractSettlementMode/0.8x fallback handles a rejected malting lot without minting | `timing-curves.ts#contractSettlementMode,#CONTRACT_FALLBACK_FACTOR; specialty-contracts.ts#maltingBarleySettlementCents` | source-verified | confirmed |
| Fusarium/DON rejection cannot still be paid the malting price | `crop-completion.ts#harvestCompletion (fusariumRejected, donRiskPct); crop-quality.ts#maltingBarleyQuality` | source-verified | confirmed |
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

Both malting and feed outlets pay settled truth with no caller override.
