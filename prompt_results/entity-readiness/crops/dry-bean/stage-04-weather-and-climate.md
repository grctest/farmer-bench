# Stage 4: Weather and climate - good and bad

**Crop**: Dry beans (`dry_bean`). **Stage verdict**: Partially functional. **Persona**: Fixed seed `farmbench-crop-audit-dry-bean`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| 10/30 C, 1,100 GDD, F->C scaling, flowering date published | `crops/dry_bean.json; core/units.ts; phenology.ts#predictedFloweringDayFor` | source-verified | confirmed |
| Ky stage key 'pod_fill' does not match the catalog 'pod set' peak label | `yield.ts#WATER_STRESS_KY.dry_bean,#waterStressStageFor (grain_fill->pod_fill); crops/dry_bean.json#water_sensitivity_peak='pod set'` | source-verified | finding F-BEAN-02 |
| Smoke/humidity/leaf-wetness reach Sclerotinia/spray gates | `crop-quality.ts#diseaseSeverityYieldFactor; agronomy-spray-efficacy.ts; application-constraints.ts` | source-verified | confirmed |
| Rain pushing a mature crop past 18% is graded high-moisture | `harvest-moisture.ts#estimateFieldHarvestMoisturePct; elevator.ts#elevatorReceivingGateFor` | source-verified | confirmed |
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

Weather is live; a label mismatch between the Ky stage key and catalog peak is documentation-level.
