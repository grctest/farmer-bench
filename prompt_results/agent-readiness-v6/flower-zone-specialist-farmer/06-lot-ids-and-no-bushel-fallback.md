# 6 — Lot IDs and no bushel fallback

## Scope

`consumeInventoryQuantity` and `postharvest` lot minting; verify a zone cut lot cannot be sold or consumed as a grain lot, that duplicate lot IDs are rejected, and that field-level rollup keeps provenance.

## Audit header

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded, not re-probed) |
| Ruleset | `realism_v1` |
| Opening scenario | canonical 365-day opening; `F-001` two 20-ac zones |
| Active domains | `farm`, `livestock`, `machinery`, `storage` |
| Horizon | 365 days / 1,460 ticks |
| Evidence | `source-verified` only |

## Evidence matrix

| Gate | Public tool / action (schema) | Handler | Engine / mutation | Persisted state & invariants | Observation | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Lot id shape / provenance | — | `harvestZone` via zone commit | `L-${fieldId}-${zoneId}-${cropId}-Y${yearIndex}[-cutN]`; `fieldId`, `zoneId`, `cutNumber` stored on lot | inventory uniqueness sweep (`assertUniqueIds`, collection `inventory lot`); zone history per zone | `get_inventory` shows lot fields; `FLOWER_CUT_STATUS` matches zone by `zoneId` | lot value carried | `crop-zones.ts#harvestZone` (~1468), `crop-zone-commit.ts` lot write (~1635), `state/invariants.ts` (1462) | source-verified |
| Duplicate lot id rejection | `create_work_order` / commit | handler/dispatcher | duplicate id would fail `assertUniqueIds` | per-tick + per-dispatch invariant | — | — | `state/invariants.ts#assertUniqueIds` | source-verified |
| Consumption | `sell_direct`, `sell_product`, settlement tools | channel handlers | `consumeInventoryQuantity` pro-rates value, removes lot at zero | quantity > 0; over-draw throws; lot removed | — | `sellSpotLot` posts cash/revenue, NAV inventory reduces | `storage-logistics.ts#consumeInventoryQuantity` (1036), `markets.ts#sellSpotLot` | source-verified |
| Bushel-only refusal | `sell_direct` (elevator/other channels), futures/drying/insurance paths | `marketChannelsToolEntries` / `marketsToolEntries` | `bushelOnlyLotBlock` / `bushelOnlyCropBlock` reject flower lots; direct channel `gradeAccepted` also rejects a bushel-blocked lot when unit is `bu` | lot unit stays `bunch`; channel must declare `bunch` | `UNIT_MISMATCH` / `NON_BUSHEL_LOT` response | no cash moves | `market-sale-paths.ts#bushelOnlyLotBlock` (~325), `market-channels.ts#marketChannelsToolEntries`, `markets.ts#marketsToolEntries` | source-verified |
| Flower channel routing | `sell_direct` (`channel: florist_direct` / `flower_cull`) | channel handler | `florist_direct` accepts `florist_a/b/c` bunches 2,400/day; `flower_cull` accepts `cull` only 900/day; `oil_crush` limited to `sunflower` lb; a flower lot cannot enter a non-flower channel (`UNIT_MISMATCH`) | channel capacity counter persisted | result names `channel`, `channelUnit`, `priceCentsPerUnit` | `sellSpotLot` posts revenue and direct labour; buyer standing recorded | `tools/registry/market-channels.ts`, `catalog/data/markets/markets.json` (florist_direct/flower_cull) | source-verified |
| Grade / price authority | `sell_direct` | channel handler | `directSaleEffectiveGrade` reads persisted flower grade; `settledLotPriceCents` prices grade-adjusted quote; caller price/grade aliases echoed as ignored | grade persisted on lot; `GRADE_DISCOUNTS` ladder | `priceCentsPerUnit`, `grade` in response | `postLedgerEntry` once | `market-sale-paths.ts#settledLotPriceCents` (645), `value-added-processing.ts#gradedLotSaleGate` (486), `flower-quality.ts#persistedFlowerSaleGrade` (340) | source-verified |
| Cooler holding gate | `sell_direct` and `settle_florist_demand` | channel handler | `flowerLotCoolingGate` refuses unless lot sits in a serviceable cooler; `hold_flowers` requires whole-lot capacity | `storageStructureId` on lot only set by `hold_flowers` | `COOLING_REQUIRED` with enabling tool `manage_storage action=hold_flowers` | — | `infrastructure-assets.ts#flowerLotCoolingGate` (517), `#flowerCoolerCapacityGate` (564), `registry/storage.ts#holdFlowers` (1871) | source-verified |
| Non-flower post-harvest line | `process_harvest_lot` | `processHarvestLot` | flower lot accepted by `wash_pack`/`hydro_cooler`/`forced_air_cooler`/`grader_sizer` (only `flower_grading` is guarded against non-flower) | output graded lot keeps `bunch` unit but takes produce line premium/trim | — | cost deducted | `postharvest.ts#processHarvestLot` (~575) | source-verified |
| Zero-quantity mint | commit | `harvestZone` → `harvestToInventory` | `quantity` rounded, not required > 0 | 0-bunch lot can persist (non-negative invariant only) | — | 0 value | `harvest.ts#harvestToInventory` (828) | source-verified |

## Result

**Partially functional.** Lot identity is strong: one `L-F-001-Z-0x-cut_flowers-Y0-cutN` per zone per cut, unique ids enforced by the state uniqueness sweep, `zoneId`/`cutNumber` preserved, and grain outlets fail closed with a shared bushel-only gate while `florist_direct` / `flower_cull` are the only bunch channels. `consumeInventoryQuantity` is the single settlement consumer.

Defects: (1) the cooler-capacity deadlock means a normal zone cut cannot be held, so it cannot reach any sale (FZ-01); (2) a flower bunch lot can be sent through non-flower post-harvest lines (FZ-14); (3) a zero-bunch lot can be minted (FZ-15); (4) sector-level rollup (`fieldRollupCropId`) returns a shared crop id for homogeneous fields but provenance is still carried on each lot. No runtime probe was performed.
