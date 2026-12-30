# 4. Planting

**Scope:** `plant_field` (`*`, mutation blocked in non-interactive Night) through
`createPlantingWorkOrder` → `maybeActivateCropWorkOrder` → `bindRunnableCropWorkOrder` →
`applyCropWorkOrderCompletion`; verify machine/operator binding or queueing, seed charged only on a
bound order, variety identity, class-scaled yield potential and inventory-unit normalization.

**Evidence baseline:** `source-verified`; seed none; ruleset `realism_v1`; horizon 365 days; no
dispatcher probe.

## Evidence matrix

| Check | Exact symbol | Evidence class | Result |
|---|---|---|---|
| Registry entry once, phase `*`, provider-visible | `registry/field-work.ts#fieldWorkToolEntries` (255), `providerVisibleTools` | source-verified | Pass |
| Night mutation block | `runner/dispatcher.ts` phase gate (`PHASE_NOT_ALLOWED` for non-interactive phase) | source-verified | Pass |
| Required args (field, crop, seed_units) | `REQUIRED_TOOL_ARGS.plant_field`; `withRequiredArgs` | source-verified | Pass |
| Aliases accepted: `fieldId`, `crop`, `cropId`, `seedUnits`, `variety`/`varietyId`/`variety_id`, `seedLotId`/`seed_lot_id` | `validateToolArgs` + `normalizeToolArgKeys` | runtime-probed (pure boundary read) | Pass |
| Catalog crop must exist | `createPlantingWorkOrder` (`UNKNOWN_CROP`) | source-verified | Pass |
| Variety crop compatibility | `varietiesForCrop(crop.id)` + `catalogVariety` crop check (`UNKNOWN_VARIETY`) | source-verified | Pass |
| Variety effect recorded on the work order | `plantEffect` includes `varietyId`, `varietyYieldFactor`, `varietyGddTarget` | source-verified | Pass |
| Machine/operator auto-bind or queue | `maybeActivateCropWorkOrder(...,{requireRunnable:true})` → `bindRunnableCropWorkOrder`; returns `QUEUED` + `activate_work_order` on capacity | source-verified | Pass (VS-02 resolved) |
| Seed consumed only on a bound order | `isBoundWorkOrder(result)` gate before `consumeSeedInventoryForPlantOrder` (1730) | source-verified | Pass |
| Queued order charged later by scheduler | `engine/scheduler/index.ts:1462–1525` consumes seed when it activates | source-verified | Pass |
| Seed inventory unit normalization | `seedLotsForPlantOrder` filters `seedUnit` minus `/ac`; `productId = seed-<crop>` + `::variety` | source-verified | Pass |
| Seed shortage returns `INSUFFICIENT_INVENTORY` + `order_input` | `requireSeedInventoryForPlantOrder` | source-verified | Pass |
| Seed cost charged to ledger | `postPlantingSeedExpense` (inventory→seed expense; provisional→cash) | source-verified | Pass |
| Variety identity persisted on the stand | `createCropStand` (`crop-completion.ts:1120`) | source-verified | Pass |
| Class-scaled yield potential | `soilClassMultiplier` in `crop-completion.ts:835` → `yieldPotential` × `varietyYieldFactor` (1066) | source-verified | Pass |
| Variety stress traits whole-field | `resolveVarietyTraits` (870); water/pest weights (1075–1100) | source-verified | Pass |
| Variety stress traits on zoned fields | `crop-zones.ts` only uses `varietyYieldFactor` | source-verified | **Fail** — F-VS-09 |
| Harvest/settlement consumes persisted variety | `applyCropWorkOrderCompletion` writes stand; harvest reads it | source-verified | Pass |
| Saved-trait seed gate | `seedLot.traitLicensed === false` → `LICENSE_REQUIRED` + fine | source-verified | Pass (fine double-charge note F-VS-04) |
| Invariant after mutation | `runner/dispatcher.ts:1660` calls `assertStateInvariants` | source-verified | Pass |

## Complete trace

### Public tool surface

| Tool | Order / domain / phase | Schema | Handler | Availability |
|---|---|---|---|---|
| `plant_field` | 11 / field_work / `*` | `schemaWithExtraArgs('plant_field', ...)` + `REQUIRED_TOOL_ARGS.plant_field` (closed, with zone scope) | `field-work.ts:255` → `createPlantingWorkOrder` | `isAgentAdmitted`; no `available`/`prerequisite`; phase `*` but Night blocked by dispatcher |

`REQUIRED_TOOL_ARGS` requires field (`field_id`/`fieldId`), crop (`crop`/`cropId`/`crop_id`), and seed
(`seed_units`/`seedUnits`). The handler also reads `variety`/`varietyId`/`variety_id`,
`seedLotId`/`seed_lot_id`, `acres`, planter setup, traffic and refuge args.

### Engine + observation

- `plant_field` first refuses a perennial-block field (`BLOCK_FIELD_OCCUPIED`), enforces
  `carryoverPlantBackDays` (`PRECONDITION_FAILED: PLANT_BACK_RESIDUE`), then calls
  `createPlantingWorkOrder`.
- `createPlantingWorkOrder` validates the field (occupied/pasture/enterprise/pond), crop, prevented
  planting, interseed support, lifecycle support, price, soil trafficability, pending crop work,
  acre and seed rate (population band), cash, seed-lot licence/chain, seed plate/meter, tender
  cleanout, seed SKU gate, frost and rotation gates, then builds `plantEffect` with
  `varietyId`/`varietyYieldFactor`/`varietyGddTarget` and other metadata.
- `maybeActivateCropWorkOrder` with `requireRunnable` → `bindRunnableCropWorkOrder`: enumerates free
  delivered serviceable machines and unbound operators, tries viable pairs, and falls back to
  `queueWorkOrder(order,'phase_capacity')` + `enablingTool:'activate_work_order'`.
- On a bound order, `consumeSeedInventoryForPlantOrder` deducts the matching seed lots (unit- and
  variety-aware) and records the work-order id once on `inputMarketSeedConsumption`; then
  `postPlantingSeedExpense` posts the seed cost to the ledger and the order is stamped
  `seedSettled: true`.
- Night completion `applyCropWorkOrderCompletion` creates the `cropStand` with `varietyId`,
  computes `yieldPotential` (includes `soilClassYieldMultiplier`), multiplies by
  `varietyYieldFactor`, and applies `soilGradingQualityFactor` at harvest.

### Persisted state / invariants

- `WorkOrderState.effectData` (`plant_crop`, variety/seed fields), `field.cropStand`, `inventory`
  (seed quantities/value), `extendedSystems.inputMarketSeedConsumption`, `ledger`, `finance.cashCents`.
- `assertStateInvariants` runs after every dispatcher call; `invariants-extra.ts` validates seed
  consumption ids.

### Observation / alert

- `plant_field` response echoes `rankedVarieties` (top 5 from `rankVarietiesCanonical`), seedbed
  factors, `rotationInterval`, warnings and `crpWarnings`.
- `Observation` projects `cropStand.varietyId` via `get_field_status`.
- A seed shortfall on an active plant order raises `SEED_INVENTORY_SHORTAGE` in
  `get_input_market` (enabling `order_input`), and the scheduler emits `SEED_INVENTORY_SHORTFALL`.

### Ledger / NAV

- Seed cost posts to `seed` expense (credit inventory when drawn from stock, cash when provisional).
- Standing crop value enters NAV via `computeNav`'s growing-crop bucket; the variety effect changes
  the yield potential the valuation grows from.

## Stage verdict

**Functional in source** for the whole-field path: planting validation, auto-binding/queueing
(VS-02 resolved), bound-only seed charging, unit/variety-aware inventory consumption, variety
persistence and class-scaled yield potential all exist. Open: zoned settlement omits variety stress
trait reweighting (**F-VS-09**, Low) and the repeated stewardship fine (**F-VS-04**, Medium) on the
licence-breach path. No runtime probe was performed.
