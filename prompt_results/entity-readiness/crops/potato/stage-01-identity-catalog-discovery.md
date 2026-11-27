# Stage 1: Identity, catalog and discovery

**Crop**: Potatoes (`potato`). **Stage verdict**: Partially functional. **Persona**: fixed seed `farmbench-crop-audit-potato`, ruleset `standard`, opening `standard`, horizon 365 days (one crop year, year index 0). No live model provider, `bun test`, full check chain, or fixed-seed dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| Catalog id/name loads via loadCropCatalog/findCropDefinition | src/farmbench/catalog/crops.ts#loadCropCatalog; #findCropDefinition; src/farmbench/catalog/schemas.ts#CROP_IDS | source-verified | confirmed |
| Seed rate and stand fraction load | src/farmbench/catalog/data/crops/potato.json; src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop | source-verified | confirmed |
| GDD basis, window, final day and yield ceiling | src/farmbench/catalog/data/crops/potato.json; src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS | source-verified | confirmed |
| Variety/specialty programme resolution | src/farmbench/engine/varieties.ts#varietiesForCrop (if any); src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS | source-verified | confirmed |
| Identity constants: Potatoes, seed 2,200 lb/ac seed pieces (3,733 seed pieces/ha); final stand null, stand null (seed pieces), 7.2 / 29 C, 1,350 C-days, no vernalization | catalog/data/crops/potato.json; src/farmbench/catalog/schemas.ts#CROP_IDS | source-verified | confirmed |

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

This stage is **Partially functional** for `potato` on source evidence. Where runtime reachability or profitability is asserted, it is explicitly marked **not re-probed**; committed catalog values are dated evidence, not proof of today's dispatcher behaviour.
