# Stage 8: Harvest timing - right, too early, too late

**Crop**: Canola/rapeseed (spring type) (`canola`). **Stage verdict**: Partially functional. **Persona**: fixed seed `farmbench-crop-audit-canola`, ruleset `standard`, opening `standard`, horizon 365 days (one crop year, year index 0). No live model provider, `bun test`, full check chain, or fixed-seed dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| Field moisture model and drydown | src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct; src/farmbench/engine/harvest.ts#drydownMoisture; #moistureDiscountCents | source-verified | confirmed |
| Shrink/lodging/delay losses | src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct; src/farmbench/engine/timing-curves.ts#shatterLossFactor; #lodgingLossFactor (advisory) | source-verified | confirmed |
| Drydown and moisture bands consumed at settlement | src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion; src/farmbench/engine/crop-quality.ts#grainMoistureBandsForCrop | source-verified | confirmed |
| Forecast shown before booking combine | src/farmbench/engine/observe.ts#buildObservation | source-verified | confirmed |
| Harvest Jul 25 - Aug 15; moisture band 8-9% ideal / 8-10% safe / severe 13%; TW 50 lb/bu (oilseed) | catalog/data/grain-handling.json; src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct | source-verified | confirmed |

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

This stage is **Partially functional** for `canola` on source evidence. Where runtime reachability or profitability is asserted, it is explicitly marked **not re-probed**; committed catalog values are dated evidence, not proof of today's dispatcher behaviour.
