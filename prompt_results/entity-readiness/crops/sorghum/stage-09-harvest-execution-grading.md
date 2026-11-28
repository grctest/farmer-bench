# Stage 9: Harvest execution and quality grading

**Crop**: Sorghum (millet) (`sorghum`). **Stage verdict**: Partially functional. **Persona**: Fixed seed `farmbench-crop-audit-sorghum`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| Header/combine settings, cracked grain, rock ingestion wired | `harvest.ts#checkMachineConfigure,#combineLossFromSettings,#crackedGrainDockPct,#applyCombineLoss,#headerMismatchOutcome,#rockIngestionOutcome; crop-completion.ts#applyCropWorkOrderCompletion` | source-verified | confirmed |
| Integer bushels, 56 lb/bu, 14% gate, grade/dock persisted, rollback | `harvest.ts#harvestToInventory; crop-completion.ts#harvestCompletion` | source-verified | confirmed |
| 110 bu/ac ceiling bounds the lot | `crops/sorghum.json#yield_ceiling; crop-completion.ts` | source-verified | confirmed |
| US No.1 unreachable at the 56 lb/bu band | `harvest.ts#harvestGrade (>=58); crop-quality.ts#grainTestWeightBand (56/56)` | source-verified | finding F-SOR-02 |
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

Execution is wired; the corn-centric US No.1 band is the only material grading defect.
