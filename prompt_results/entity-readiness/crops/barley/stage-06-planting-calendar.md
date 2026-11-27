# Stage 6: Planting calendar - right, too early, too late

**Crop**: Barley (spring type) (`barley`). **Stage verdict**: Partially functional. **Persona**: fixed seed `farmbench-crop-audit-barley`, ruleset `standard`, opening `standard`, horizon 365 days (one crop year, year index 0). No live model provider, `bun test`, full check chain, or fixed-seed dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| Planting slope, soil gate and coverage factor live | src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES; #plantingDateYieldFactor; #calibratedPlantingYieldFactor; #finalPlantingCoverage; #FINAL_PLANTING_VOID_FACTOR | source-verified | confirmed |
| Final planting day | src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS; src/farmbench/tools/work-order-planning.ts | source-verified | confirmed |
| Replant rebinds seed/labour/machine | src/farmbench/engine/crop-zones.ts#replantTriggered; src/farmbench/engine/timing-curves.ts#replantEconomics; scheduler activation | source-verified | confirmed |
| Prevented-planting uses the same calendar | src/farmbench/engine/insurance-engine.ts; src/farmbench/engine/finance/insurance-night.ts | source-verified | confirmed |
| Window Mar 20 - Apr 25 (opt Mar 25 - Apr 10); final day 125; gate spring_grain calibrated 3 C (legacy barley 4 C; catalog GDD base 4 C) | src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES; #FINAL_PLANTING_DAYS; #finalPlantingCoverage | source-verified | confirmed |

## Complete trace

- **Exposed**: implemented with the qualification recorded in the stage verdict above; runtime not re-probed.
- **Reachable**: implemented with the qualification recorded in the stage verdict above; runtime not re-probed.
- **Executed**: implemented with the qualification recorded in the stage verdict above; runtime not re-probed.
- **Effective**: implemented with the qualification recorded in the stage verdict above; runtime not re-probed.
- **Observable and recoverable**: implemented with the qualification recorded in the stage verdict above; runtime not re-probed.
- **Settled and durable**: implemented with the qualification recorded in the stage verdict above; runtime not re-probed.
- **Repeatable and economical**: implemented with the qualification recorded in the stage verdict above; runtime not re-probed.

### Tool / action and availability

- Public action surface: `TOOL_REGISTRY` -> `providerVisibleTools`/`exportToolSchemas` -> `availableToolsForState` -> `validateToolArgs`/`normalizeToolArgKeys` -> `invokeTool` (`src/farmbench/tools/registry.ts`).
- Stage-specific observation reaches the agent through `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/engine/observe-views.ts#buildObservationTail`.
- Persisted truth: field/stand via `src/farmbench/engine/state/field-state.ts`, lots via `src/farmbench/engine/state/storage-state.ts`, cash/ledger via `src/farmbench/engine/ledger.ts#postLedgerEntry`, invariants via `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Stage conclusion

This stage is **Partially functional** for `barley` on source evidence. Where runtime reachability or profitability is asserted, it is explicitly marked **not re-probed**; committed catalog values are dated evidence, not proof of today's dispatcher behaviour.
