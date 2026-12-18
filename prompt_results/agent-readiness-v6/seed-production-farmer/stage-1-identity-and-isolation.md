# Stage 1 — Identity and isolation

**Question:** Do `isApprovedSeedSku` and `seedSkuGateMet` resolve the farm's seed SKUs through planting so a seed crop is distinct from a commercial grain crop?

**Verdict: Partial (source-verified).** The two helpers are live and are called from the plant-creation and activation guards, but (a) the gate is only consulted when a *signed specialty contract* supplies a programme id, (b) `seedSkuGateMet` returns `true` when no programme id is present (SP-03), and (c) the harvested output carries no `seedLot` seam, so a "seed crop" is not a distinct product at harvest (SP-02).

## Evidence matrix

| Claim | Evidence class | Source symbol / line |
|---|---|---|
| `isApprovedSeedSku` resolves a SKU against a programme's approved list | source-verified | `engine/specialty-contracts.ts#isApprovedSeedSku` (580–592); normalizes `seed-corn_early`→`seed-corn` (590) |
| `seedSkuGateMet` is live and consulted at plant-create | source-verified | `tools/registry-work-order-planting.ts` 1310–1332 (`seedSkuGateMet(programmeId, skuId)`) |
| `seedSkuGateMet` is consulted at activation | source-verified | `tools/registry-work-order-activation.ts` 671–688 |
| Programme id comes only from a **signed contract**, never from the seed lot | source-verified | `programmeIdForContract` (specialty-contracts.ts 594–615); both call sites pass `programmeIdForContract(state, contractId)` |
| No contract → no SKU check at all | source-verified | `if (programmeId !== undefined)` guard at planting.ts 1313 |
| `seedSkuGateMet(undefined, …)` returns `true` (fail-open) | source-verified | specialty-contracts.ts 621 |
| Approved seed SKUs are catalog **input** products | source-verified | `catalog/data/products/seed.json` (`seed-corn`, `seed-corn_early`, etc.; category `seed`, units seeds/bu/lb) |
| Harvest output has `productId = cropId`, no `seedLot` | source-verified | `engine/harvest.ts#harvestToInventory` 912–947 |
| Tool registry rejects duplicate names; provider visibility admits non-placeholders | source-verified | `tools/registry.ts#TOOL_BY_NAME` 908–913, `#providerVisibleTools` 968–970 |

## Complete trace

- **Public tool / exact schema:** `plant_field` (domain `field_work`, action `plant`, phase `'*'`), schema `schemaWithExtraArgs('plant_field','field_work',ZONE_SCOPE_PROPERTIES)` — `tools/registry/field-work.ts#fieldWorkToolEntries` 287–303. Handler delegates to `createPlantingWorkOrder` at 363. `seedLotId`/`seed_lot_id` is an accepted alias (`registry-work-order-planting.ts` 1106–1108). `activate_work_order` (domain `scheduler`, action `activate`, phase `M/A/E`) at `tools/registry/scheduler.ts` 385–394 delegates to `activateOperationWorkOrder`.
- **Registration / availability:** exactly one registry entry each (`TOOL_BY_NAME` throws on duplicate, registry.ts 908–913); `providerVisibleTools()` admits them (`placeholder !== true`, `agentSafe !== false`); `availableToolsForState` filters by phase, `available`, `prerequisite`, and livestock-only set (registry.ts 1054–1078). Both tools are in `M/A/E` (and `plant_field` is `'*'`), so an agent can reach them in every interactive phase.
- **Handler:** `createPlantingWorkOrder` resolves `seedLotId`, checks the lot exists, checks `traitLicensed === false` (fine), `seedLotPlantingEligibility`, and product match (planting.ts 1159–1225). The SKU gate runs at 1310–1332 using `programmeIdForContract(state, contractId)`. Activation rechecks at `registry-work-order-activation.ts` 632–689.
- **Engine mutation:** the plant work order's `effectData` carries `seedLotId`, variety and contract id; seed consumption is resolved by `resolveSeedInventory` / `seedLotsForPlantOrder` in `input-market.ts` (1379–1404, 1507). No seed-lot mutation at harvest.
- **Scheduler / Night:** planting work orders are bound by `activate_work_order` and completed through `crop-completion` / `crop-zone-commit`, which read `effectData.seedLotId` only for establishment quality (`crop-completion.ts#seedLotEstablishmentFactor` 225–259; `crop-zone-commit.ts` 818–834).
- **Persisted state / invariants:** `SeedLotState` interface at `engine/state/foundation-seams.ts` 191–205; stored on `InventoryLotState.seedLot` (`storage-state.ts` 72–74). Invariant shape checks at `invariants-foundation.ts` 140–165, 812.
- **Observation / alert:** `get_inventory` (`observe.ts` 418–445) returns lots including the seed seam; `get_work_orders` returns proposed orders and `buildObservation` surfaces `activate_work_order` hints. Seed-desk read helpers are in `_elysia` / `_astro` UI, not the agent tool surface.
- **Ledger / NAV settlement:** seed purchase posts cash→inventory at `placeInputOrder`; no cash is posted for a harvested seed lot because no such lot exists. Fines post `losses`/`cash` (see stage 3).
- **Exact source symbols:** `isApprovedSeedSku`, `seedSkuGateMet`, `programmeIdForContract`, `isCornEarlyVariety`, `SPECIALTY_PROGRAMME_TERMS`, `createPlantingWorkOrder`, `activateOperationWorkOrder`, `harvestToInventory`.

## Gate assessment

| Gate | Status | Note |
|---|---|---|
| Exposed | Pass (source-verified) | One entry each; schemas admit aliases; provider-visible |
| Reachable | Pass | Reachable in M/A/E with no hidden prerequisite for `plant_field` |
| Executed | Partial | Gate runs only with a contract; `programmeId === undefined` → `true` |
| Effective | Partial | SKU approval affects planting eligibility, but no seed product is produced at harvest |
| Observable & recoverable | Pass | `get_inventory` / `get_work_orders` expose lots and orders |
| Settled & durable | Fail | No certified-seed lot is created or settled (SP-02) |
| Repeatable & economical | Fail | No seed revenue lane (SP-02) |

**Finding links:** SP-03 (High), SP-02 (Critical). See [findings-and-fixes.md](findings-and-fixes.md).
