# Stage 9: Harvest execution and quality grading

**Crop**: Oats (`oats`). **Stage verdict**: Partially functional. **Persona**: fixed seed `farmbench-crop-audit-oats`, ruleset `standard`, opening `standard`, horizon 365 days (one crop year, year index 0). No live model provider, `bun test`, full check chain, or fixed-seed dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| Work order binds machine/operator and rejects mismatch | src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict; src/farmbench/engine/harvest.ts#headerMismatchOutcome; #rockIngestionOutcome | source-verified | confirmed |
| Combine settings drive loss and dockage | src/farmbench/engine/harvest.ts#combineLossFromSettings; src/farmbench/engine/machinery.ts#combineRotorLossPct; src/farmbench/engine/machinery-system.ts#applyCombineLoss | source-verified | confirmed |
| Lot mint, integer quantity, grade/dockage, rollback | src/farmbench/engine/harvest.ts#harvestToInventory; src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion | source-verified | confirmed |
| Nutrient export reconciled | src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest | source-verified | confirmed |
| Ceiling 90 bu/ac bu/ac; TW 32 lb/bu; severe 16% | src/farmbench/engine/harvest.ts#harvestToInventory; src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion | source-verified | confirmed |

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

This stage is **Partially functional** for `oats` on source evidence. Where runtime reachability or profitability is asserted, it is explicitly marked **not re-probed**; committed catalog values are dated evidence, not proof of today's dispatcher behaviour.
