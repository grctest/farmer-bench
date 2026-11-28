# Stage 6: Planting calendar - right, too early, too late

**Crop**: Oats (`oats`). **Stage verdict**: Partially functional. **Persona**: Fixed seed `farmbench-crop-audit-oats`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| Mar 20-Apr 25 window and day-120 void live | `timing-curves.ts#PLANTING_SLOPES.oats,#plantingDateYieldFactor,#FINAL_PLANTING_DAYS,#FINAL_PLANTING_VOID_FACTOR` | source-verified | confirmed |
| Calibrated spring-grain soil gate is 3 C, not 4.4/4 C | `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.spring_grain.minSoilTempC; #calibratedPlantingCropForCrop('oats')` | source-verified | finding F-OAT-02 |
| Replant rebinds resources and grows a new stand; bu/ac debited at 32 lb/bu | `tools/registry-work-orders.ts#maybeActivateCropWorkOrder; crop-completion.ts#applyCropWorkOrderCompletion; seed-populations.ts#seedPopulationForCrop` | source-verified | confirmed |
| Insurance prevented-planting uses day-120 calendar | `timing-curves.ts#FINAL_PLANTING_DAYS.oats; insurance.ts` | source-verified | confirmed |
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

Calendar and void factor are live; the shared calibrated soil gate sits below the published cool-season base.
