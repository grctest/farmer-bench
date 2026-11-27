# Stage 8: Harvest timing - right, too early, too late

**Crop**: Barley (spring type) (`barley`). **Stage verdict**: Fully functional. **Persona**: fixed seed `farmbench-crop-audit-barley`, ruleset `standard`, opening `standard`, horizon 365 days (one crop year, year index 0). No live model provider, `bun test`, full check chain, or fixed-seed dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| Field moisture model and drydown | src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct; src/farmbench/engine/harvest.ts#drydownMoisture; #moistureDiscountCents | source-verified | confirmed |
| Shrink/lodging/delay losses | src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct; src/farmbench/engine/timing-curves.ts#shatterLossFactor; #lodgingLossFactor (advisory) | source-verified | confirmed |
| Drydown and moisture bands consumed at settlement | src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion; src/farmbench/engine/crop-quality.ts#grainMoistureBandsForCrop | source-verified | confirmed |
| Forecast shown before booking combine | src/farmbench/engine/observe.ts#buildObservation | source-verified | confirmed |
| Harvest Jul 5 - Aug 10; moisture band 12.5-13% ideal / 12-13% safe / severe 15%; TW 48 lb/bu | catalog/data/grain-handling.json; src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct | source-verified | confirmed |

## Complete trace

- **Exposed**: source-verified present for Barley (spring type); runtime not re-probed.
- **Reachable**: source-verified present for Barley (spring type); runtime not re-probed.
- **Executed**: source-verified present for Barley (spring type); runtime not re-probed.
- **Effective**: source-verified present for Barley (spring type); runtime not re-probed.
- **Observable and recoverable**: source-verified present for Barley (spring type); runtime not re-probed.
- **Settled and durable**: source-verified present for Barley (spring type); runtime not re-probed.
- **Repeatable and economical**: source-verified present for Barley (spring type); runtime not re-probed.

### Tool / action and availability

- Public action surface: `TOOL_REGISTRY` -> `providerVisibleTools`/`exportToolSchemas` -> `availableToolsForState` -> `validateToolArgs`/`normalizeToolArgKeys` -> `invokeTool` (`src/farmbench/tools/registry.ts`).
- Stage-specific observation reaches the agent through `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/engine/observe-views.ts#buildObservationTail`.
- Persisted truth: field/stand via `src/farmbench/engine/state/field-state.ts`, lots via `src/farmbench/engine/state/storage-state.ts`, cash/ledger via `src/farmbench/engine/ledger.ts#postLedgerEntry`, invariants via `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Stage conclusion

This stage is **Fully functional** for `barley` on source evidence. Where runtime reachability or profitability is asserted, it is explicitly marked **not re-probed**; committed catalog values are dated evidence, not proof of today's dispatcher behaviour.
