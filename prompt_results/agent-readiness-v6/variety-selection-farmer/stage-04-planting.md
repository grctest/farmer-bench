# Stage 4 — Planting

**Public tool/action:** `plant_field` (field_work, declared `phase: '*'`, but the dispatcher
blocks non-interactive Night mutations). Handler delegates to
`registry-work-order-planting.ts#createPlantingWorkOrder`.

**Verdict:** **fully functional** for the variety-matching persona. Required arguments,
aliases, auto-binding with queue fallback, seed charged only on a bound order, variety identity
persisted into the stand, and inventory-unit normalization are all live. VS-02 (prior finding)
is resolved.

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| `plant_field` registered once; handler resolves field + crop aliases + `seedUnits` | source-verified | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` L288-366; `registry-work-order-planting.ts#createPlantingWorkOrder` L661-727, L968-991 |
| Night mutation blocked despite `phase:'*'` | source-verified | `src/farmbench/runner/dispatcher.ts#invokeToolCore` L1242-1262 |
| Variety validated against engine + catalog union; effect persisted | source-verified | `registry-work-order-planting.ts` L777-825; `engine/crop-completion.ts#resolveVarietyTraits` L416-457, `#applyPlantCompletion` L869, L1117-1127 |
| Auto-bind free capable machine/operator, queue fallback (VS-02 fix) | source-verified | `registry-work-orders.ts#activateCropWorkOrderCore` L2677-2686; `registry-work-order-zones.ts#bindRunnableCropWorkOrder` L477-513 |
| Seed gated on real inventory; charged only when bound | source-verified | `engine/input-market.ts#requireSeedInventoryForPlantOrder` L1421-1483, `#consumeSeedInventoryForPlantOrder` L1489-1548; `registry-work-order-planting.ts` L1613-1682 |
| Inventory-unit normalization (strip `/ac`) | source-verified | `registry-work-order-planting.ts#resolveSeedInventory` L471-486; `input-market.ts#seedLotsForPlantOrder` L1383-1392 |
| Class-scaled yield potential at planting | source-verified | `crop-completion.ts` L834, L1051-1072; `engine/yield.ts#yieldPotential` L18 |
| Seed identity and saved-trait block at planting | source-verified | `registry-work-order-planting.ts` L1159-1225; `engine/varieties.ts#seedLotPlantingEligibility` L334-358 |
| `applyCropWorkOrderCompletion` live from scheduler | source-verified | `engine/scheduler/index.ts` L2689; `crop-completion.ts#applyCropWorkOrderCompletion` L1738, `#applyPlantCompletion` L1817 |

## Complete trace

- **Exposed.** One `plant_field` entry at order 11 (field-work.ts L291). Declared schema via
  `schemaWithExtraArgs` includes `fieldId`/`field_id`, `crop`/`cropId`/`crop_id`,
  `seedUnits`/`seed_units`, `variety`/`varietyId`/`variety_id`, `seedLotId`/`seed_lot_id`,
  machine/operator ids and zone scopes (source-verified).
- **Reachable.** `plant_field` needs an unoccupied, trafficable, non-enterprise field; a
  perennial block, pond, pasture, energy site or herbicide carryover blocks it with named
  enabling tools (field-work.ts L309-362; registry-work-order-planting.ts L674-716). Seed must
  be in inventory (`INSUFFICIENT_INVENTORY` with `enablingTool: order_input`) (L1615-1617).
- **Executed.** `createPlantingWorkOrder` resolves crop, validates the variety against
  `varietiesForCrop(crop.id)` and the catalog union, builds `varietyEffect` (varietyId,
  varietyYieldFactor, varietyGddTarget), checks seed inventory and saved-trait eligibility,
  creates the order, then calls `maybeActivateCropWorkOrder(..., { requireRunnable: true })`
  (L1591-1663). With no explicit machine/operator it calls `bindRunnableCropWorkOrder`, which
  loops free machines × operators and queues on `phase_capacity` if the fleet is busy
  (registry-work-orders.ts L2677-2686; registry-work-order-zones.ts L477-513) — the VS-02 fix.
  Supplying only one of machine/operator is refused (`VALIDATION_ERROR`), as documented.
- **Effective.** On scheduler completion (`engine/scheduler/index.ts` L2689), `applyPlantCompletion`
  folds `varietyYieldFactor` into `yieldPotential` (crop-completion.ts L1053-1072), persists
  `varietyId` and clamped `varietyGddTarget` on the `CropStand` (L1117-1127), and uses variety
  cold/drought/disease traits to adjust germination and stress sensitivities (L869-884,
  L1077-1099). The stand is the persisted truth for later harvest (source-verified).
- **Observable and recoverable.** `workOrderId`, `workOrderStatus`, `enablingTool`,
  `rankedVarieties` (top 5 advisory), `seedSource`, `predictedSeedQuality`, planting-window and
  horizon warnings are returned (registry-work-order-planting.ts L1734-1792). Codes
  `UNKNOWN_VARIETY`, `FIELD_OCCUPIED`, `COLD_SEEDBED_ZERO_YIELD`, `LICENSE_REQUIRED`,
  `REFUGE_REQUIRED/SHORTFALL`, `INSUFFICIENT_INVENTORY` are specific and non-destructive.
- **Settled and durable.** Seed leaves inventory only when the order is bound
  (`isBoundWorkOrder` at L1668-1682); a queued order keeps its seed. The ledger posts
  `seed` debit / `inventory` credit for the consumed value (L587-606). The stand and variety
  identity survive ticks and the year boundary through state snapshots (source-verified).
- **Repeatable and economical.** A duplicate activation is blocked by
  `consumeSeedInventoryForPlantOrder`'s `ALREADY_CONSUMED` guard (input-market.ts L1495-1505).
  A second cycle requires a new order and new seed; structurally supported, not runtime-probed.

## Finding pointers

- None open at this stage. VS-02 is resolved (see findings-and-fixes.md).

## Notes / limitations

- `seedCostCents` falls back to a provisional estimate only when no catalog is present; in a
  catalog run `requireSeedInventoryForPlantOrder` makes that fallback unreachable (L1614-1617).
  This is consistent with the docs but worth noting for non-catalog drivers (source-verified).
- `resolveVarietyTraits().yieldPotentialFactor` is computed but unused here; yield comes only
  from `effectData.varietyYieldFactor` — latent dual-authority drift (VS-06, Low).
- No runtime probe; binding and completion are static traces.
