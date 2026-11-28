# Stage 10: Sale economics by quality grade

**Crop**: Potatoes (`potato`). **Stage verdict**: Partially functional. **Persona**: Fixed seed `farmbench-crop-audit-potato`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| GRADE_DISCOUNTS/settledLotPriceCents/buildSettlementTicket at every outlet | `grade-discounts.ts#GRADE_DISCOUNTS; market-sale-paths.ts#settledLotPriceCents; elevator.ts#buildSettlementTicket; tools/registry/markets-specialty.ts` | source-verified | confirmed |
| US No.2/sample earns less than US No.1; buyer cannot supply a price | `market-sale-paths.ts#settledLotPriceCents; grade-discounts.ts` | source-verified | confirmed |
| ware_potato identity/cure/grade gates checked before premium | `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | source-verified | confirmed |
| CONTRACT_GATED_CROPS is a price fallback, not a hard sale prerequisite | `timing-curves.ts#CONTRACT_GATED_CROPS,#CONTRACT_DISCOUNTED_CROPS,#CONTRACT_FALLBACK_FACTOR,#contractSettlementMode` | source-verified | finding F-POT-01 |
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

Grade-true settlement holds; the signed-buyer prerequisite asserted by the prompt is not a hard gate.
