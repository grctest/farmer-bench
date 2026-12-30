# Acquisition and planting

## Run context

Seed: not executed (intended `--seed 1`). Ruleset: `standard`. Opening: `standard` canonical (40 acres
F-001 with two opening zones, $100,000 cash, no root-crop specialist implements). Horizon: 365 days.
Runtime probe: not performed.

## Scope

`order_input` and `plant_field`; verify `seed-potato` and `seed-sugar_beet` catalog IDs, seed units,
rotation spacing, soil preparation, work-order activation, and field eligibility.

## Evidence matrix

| Stage check | Public tool / action | Exact schema | Registration & availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Buy root seed | `order_input` / `order_input` | Declared `inputActionSchema('order_input')`: `product`/`item`, `quantity`/`qty`, `supplier`, `variety`, `deliveryDay`, seed flags | `inputsToolEntries` order 51, domain `inputs`, phase `M/A/E`; catalog product must exist | Looks up product, supplier; validates variety crop match, refuge gate, COD gate; calls `placeInputOrder` | Creates scheduled delivery (`state.scheduled`), debits cash/ledger on order per `placeInputOrder` | Input delivery tick on next morning | `state.scheduled` entry; `finance.cashCents`; `ledger` | `get_observation.pendingInputs`; `get_inventory` after delivery | Debit `inputs`/credit `cash` per `placeInputOrder` | `tools/registry/inputs.ts#order_input`; `engine/input-market.ts#placeInputOrder` | source-verified |
| Seed catalog IDs | `order_input` | — | `catalog/data/products/seed.json` | `seed-potato` ($0.28/lb) and `seed-sugar_beet` ($0.01/seed) | — | — | — | — | — | `catalog/data/products/seed.json` | source-verified |
| Seed units | `plant_field` | `seedUnits`/`seed_units`, optional `seedLotId`, `seedPlateId` | `fieldWorkToolEntries` order 11, domain `field_work`, phase `*` | `createPlantingWorkOrder`: `seedUnits` must be positive whole integer; `effectivePlantingSeedRate` → potato 2200 lb/ac, sugar beet 55,000 seeds/ac | `resolveSeedInventory` consumes matching seed lot (or charges provisional seed cost if absent) | Planting completion by scheduler work-order pass | Work order effect carries seed/plant crop; crop stand created on completion | `get_field_status` shows crop stand; out-of-band population returns `populationWarning` | Seed inventory lot value consumed; cash only if provisional cost | `tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `planting-seed.ts#effectivePlantingSeedRate` | source-verified |
| Field eligibility & soil prep | `plant_field` | `fieldId`/`field_id`, `cropId`/`crop_id`/`crop`, `acres`, `machineId`, `operator`, `trafficOverride` | Same as above | Refuses perennial block, pasture, fish pond, enterprise use, prevented-planting encumbrance, non-trafficable soil (unless override), cold seedbed (`COLD_SEEDBED_ZERO_YIELD`), frost risk (`FROST_RISK`) | No mutation on refusal | — | No state change on rejection | Specific codes + `enablingTool` | None | `tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder`; `crop-interventions.ts#plantingSeedbedAssessment` | source-verified |
| Rotation spacing | n/a at plant time | — | `carryoverPlantBackDays` + `refinedRotationQualityFactor` | Herbicide carry-over blocks planting (`PLANT_BACK_RESIDUE`, `waitUntilDay`); rotation history is priced at harvest | — | — | Field history read; no explicit rotation gate refusal for potato/sugar beet | `get_soil_status.rotationPathogenPressure` | None at plant | `engine/application-constraints.ts#carryoverPlantBackDays`; `engine/crop-quality.ts#refinedRotationQualityFactor` | source-verified |
| Work-order activation | `plant_field` → `activate_work_order` | `plant_field` auto-bind; `activate_work_order` accepts `orderId` | `order` machine/operator auto-bind gate in `maybeActivateCropWorkOrder`; `planter_8row` has empty `crop_scope` (covers potato/sugar beet) | `maybeActivateCropWorkOrder` binds a runnable planter + operator or queues with `enablingTool: 'activate_work_order'` | Adds `workOrders` when runnable/queued | Scheduler `index.ts` progresses crop work orders and calls `applyFieldOperationCompletion` | `state.workOrders` | `get_work_orders` / observation queue | Fuel/labour/wear post at completion | `tools/registry-work-order-activation.ts#maybeActivateCropWorkOrder`; `engine/scheduler/machine-capability.ts` | source-verified |
| Root-specialist equipment need | `buy_machine` / `lease_machine` | `equipmentId`, `used`, options | `machinery` domain, phase `M/A/E`; T2/T3 gated by `machineTierAllowedFor` | Potato planter `potato_planter_4row` (T2), potato harvester `potato_harvester_2row` (T2, 35-day lead new, used immediate), beet lifter `beet_defoliator_lifter` (T3, 42-day lead new, used immediate) | Adds machine or lease line | `machineTierAllowedFor` requires `operatorQualifiedTiers` or an employed worker with `equipment_training` | `state.machinery.machines`; `operatorQualifiedTiers`; no root catalog implement in the standard starting fleet (`equipment.json.starting_fleet`) | Refusal names `manage_workforce action=certify certification=equipment_training` | `buy_machine` costs `purchase_price_cents`/`used_price_cents`; `lease_machine` posts lease obligation | `tools/registry/machinery.ts#buy_machine`; `engine/equipment-acquisition.ts#machineTierAllowedFor` | source-verified |

## Trace

1. **Acquisition.** `order_input` resolves `seed-potato` or `seed-sugar_beet` from
   `catalog/data/products/seed.json`, validates the variety/crop pairing, supplier stock and COD gates,
   then `placeInputOrder` schedules the next-morning delivery. Potatoes need 2,200 lb/ac × 40 ac = 88,000
   lb; sugar beet needs 55,000 seeds/ac × 40 ac = 2,200,000 seeds. Both are whole integers and fit the
   `seedUnits` contract.
2. **Planting eligibility.** `plant_field` resolves the field and runs the shared gates: perennial
   block, pasture, pond, enterprise use, prevented planting, interseed eligibility, unsupported crop,
   herbicide carry-over plant-back, trafficability, cold-seedbed, frost risk, and pending work orders.
   The standard opening field `F-001` has two zones (`buildOpeningStripZonesForField`), so the handler
   routes into `createZonedPlantingWorkOrder`, which applies the same seed and population checks per
   booked zone.
3. **Work-order binding.** `createOperationWorkOrder` mints `harvest`/`plant` orders;
   `maybeActivateCropWorkOrder` binds a runnable machine + operator or returns `QUEUED` with
   `enablingTool: 'activate_work_order'`. The opening `planter_8row` (`crop_scope: []`) is capable of
   planting both root crops. A specialist planter (`potato_planter_4row`, crop_scope `["potato"]`) is
   optional.
4. **Root harvest equipment is NOT in the starting fleet.** `buy_machine` requires T2/T3 qualification
   (`machineTierAllowedFor`); an unqualified purchase is refused with
   `TIER_NOT_QUALIFIED` and `enablingTool: 'manage_workforce'`. Used listings deliver immediately;
   new listings carry 35/42-day lead times that still fit before the Aug/Sep harvest windows if ordered
   early. This is reachable, but only after first acquiring `equipment_training`.
5. **Rotation.** `refinedRotationQualityFactor` reads the last four `fieldHistory` entries and applies
   consecutive-root (0.96) and pathogen (0.08×pressure) factors at harvest. There is no plant-time
   rotation refusal for potato/sugar beet, so a repeat planting is allowed and priced later.
6. **Accounting.** Seed inventory is consumed from the inventory lot (no cash movement) or, when no
   matching seed is on hand, `createPlantingWorkOrder` charges a provisional seed cost. Fuel, labour and
   machinery wear are settled when the work order completes.

## Stage verdict

**Exposed / reachable / executed (source-verified).** Both catalog seed IDs exist and are purchasable;
planting handles root seed units, zones, rotation pricing, and work-order queueing. The only root-
specific friction is the mandatory T2/T3 `equipment_training` qualification and the absence of root
implements from the starting fleet (F24-family economic friction, not a blocker). No runtime probe was
run; no dispatcher path success is claimed.
