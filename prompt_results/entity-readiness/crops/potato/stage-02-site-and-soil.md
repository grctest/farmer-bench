# Stage 2: Site and soil - best and worst ground

**Crop**: Potatoes (`potato`). **Stage verdict**: Partially functional. **Persona**: Fixed seed `farmbench-crop-audit-potato`; ruleset `standard`; opening scenario `standard`; horizon 365 days (one crop year). No live model provider, `bun test`, full check chain, or fixed-seed public-dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| Soil/pH/trafficability/compaction/stone inputs reach the decision path | `crop-quality.ts#refinedRotationQualityFactor; engine/soil-grading.ts; observe-views.ts#buildObservationTail` | source-verified | confirmed |
| Rotation interval 3 and solanaceous pathogen pressure live | `crop-quality.ts#ROTATION_INTERVAL_YEARS.potato,#ROTATION_PATHOGEN_HOST_GROUPS,#rotationPathogenPressure` | source-verified | confirmed |
| Mandatory plow after potato registered | `crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS` | source-verified | confirmed |
| Cure bands disagree: catalog 10-15 C, prompt 13-16 C, implementation soil-temp >25/>20/>=7 | `grain-handling.json (potato cure note); crops/potato.json; crop-quality.ts#potatoCureOutcome.curingDays` | source-verified | finding F-POT-02 |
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

Soil and rotation/plow gates are live; cure-temperature bands are inconsistent across artifacts.
