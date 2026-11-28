# Stage 13: Profit, invariants and repeatability

**Crop**: Pumpkins (`pumpkin`). **Stage verdict**: Not verifiable. **Persona**: Fixed seed `farmbench-crop-audit-pumpkin`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| Fixed-seed reconciliation through pollination contract, hand labour and 4¢/lb sale | `tools/registry.ts#invokeTool; ledger.ts#postLedgerEntry; scoring.ts#scoreFarmRun` | runtime-probed (NOT RUN) | not re-probed |
| Catalog 25,000 lb/ac x 4¢/lb is a stale illustration | `crops/pumpkin.json` | committed-artifact | reference only |
| Second-season rotation interval and pathogen pressure durable | `crop-quality.ts#ROTATION_INTERVAL_YEARS.pumpkin,#rotationPathogenPressure` | source-verified | confirmed |
| Guard paths fail safely (late planting, frost, no pollination, chilled holding) | `timing-curves.ts; yield.ts#frostStressFactor; bees.ts; crop-quality.ts#advanceStoredCropQuality` | source-verified | confirmed |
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

Technical support is source-verified; profitability is **not verifiable** without an authorised playthrough.
