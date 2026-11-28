# Stage 9: Harvest execution and quality grading

**Crop**: Potatoes (`potato`). **Stage verdict**: Partially functional. **Persona**: Fixed seed `farmbench-crop-audit-potato`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| potato_harvester_2row scope rejects a generic harvester | `scheduler/machine-capability.ts#headerCoversCrop; crop-completion.ts#applyCropWorkOrderCompletion` | source-verified | confirmed |
| Bruise/stone damage graded; 550 cwt/ac as integer hundredweight; grade persisted; rollback | `crop-completion.ts#harvestCompletion; harvest.ts#harvestToInventory; grade-discounts.ts#GRADE_DISCOUNTS` | source-verified | confirmed |
| potatoBlightPressure and potatoCureOutcome drive US No.1/No.2/sample with storability 0.45-0.95, 1-12%/30d | `crop-quality.ts#potatoBlightPressure,#potatoCureOutcome,#advanceStoredCropQuality` | source-verified | confirmed |
| Machine/plow gates not runtime-probed | `scheduler/machine-capability.ts#headerCoversCrop; crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS` | runtime-probed (NOT RUN) | finding F-POT-04 |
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

Harvest execution and grading are wired; refusal/plow behaviour is not runtime-probed.
