# Stage 11: Storage - ideal conditions, rot by condition, spoilage-to-price

**Crop**: Pumpkins (`pumpkin`). **Stage verdict**: Partially functional. **Persona**: fixed seed `farmbench-crop-audit-pumpkin`, ruleset `standard`, opening `standard`, horizon 365 days (one crop year, year index 0). No live model provider, `bun test`, full check chain, or fixed-seed dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| Safe moisture, drying and aeration | src/farmbench/engine/drying.ts#safeStorageMoisture; #estimateDrying; #planDryerBatch; #aerationEquilibriumMoisturePct; #mycotoxinRiskIndex | source-verified | confirmed |
| Night rot and wet-holding clocks | src/farmbench/engine/market-system.ts (grainNightShrinkLoss, advanceWetHoldingClocks, siloHeatingRisk callers); src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks; #binSpoilageLossBu | source-verified | confirmed |
| Mixing and bin-entry safety gate | src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare; #binMixingDecision; src/farmbench/engine/bin-entry.ts#binEntryAllowed | source-verified | confirmed |
| Spoilage flows into grade and price | src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality; #grainGradeAfterStorageDays; src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents | source-verified | confirmed |
| Storage profile: safe 10-13 C, 70-75% RH, ideal 80-85% fruit water; self-heating/mould path active where classified | catalog/data/grain-handling.json; src/farmbench/engine/drying.ts; src/farmbench/engine/storage-logistics.ts | source-verified | confirmed |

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

This stage is **Partially functional** for `pumpkin` on source evidence. Where runtime reachability or profitability is asserted, it is explicitly marked **not re-probed**; committed catalog values are dated evidence, not proof of today's dispatcher behaviour.
