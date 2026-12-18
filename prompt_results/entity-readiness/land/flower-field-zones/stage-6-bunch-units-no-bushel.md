# Stage 6 — Bunch/stem units and the no-bushel-fallback rule

**Verdict: Fully functional** (source-verified). No finding. This is one of the prompt's three defining constraints and it holds on the current zoned path.

## Gates

| Gate | Result |
|---|---|
| Exposed | `ZoneCommodityLot.unit` is `'bunch'` for flowers; inventory reads publish `unit`, `grade`, `cutNumber`. |
| Reachable | Flower crops resolve to catalog `yield_ceiling.unit: 'bunch/ac'` and `base_price.unit: 'bunch'`. |
| Executed | `harvestZone` chooses the flower branch for `isFlowerCropId(stand.cropId)`; `harvestToInventory` mints an integer-count lot. |
| Effective | Flower lots carry null moisture/test weight, `FLOWER_HANDLING_CLASS`, flower grade and a cut-suffixed id; bushel harvest log stays zero. |
| Observable/recoverable | `get_inventory` shows bunch lots; mass-based outlets refuse via `flowerLotMassPathRefusal`/`FLOWER_BUNCH_ONLY_CODE`. |
| Settled/durable | Bunch quantity integer and safe; lot persisted with `fieldId`/`zoneId`/`cutNumber`. |
| Repeatable | Deterministic per-zone yield math; no bushel fallback can be reached for flower ids. |

## Evidence matrix

| Claim | Exact symbol | Class |
|---|---|---|
| Bunch is canonical sale unit | `flower-contract.ts#FLOWER_SALE_UNIT` (25), `#FLOWER_YIELD_UNIT` (26), `#FLOWER_STEMS_PER_BUNCH` (46–49), `#FLOWER_NET_WEIGHT_LB_PER_BUNCH` (57–62) | source-verified |
| Flower lot branch uses bunch + null grain fields | `crop-zones.ts#harvestZone` lines 1339–1354, 1392–1405 (`unit: isFlower ? FLOWER_SALE_UNIT : stand.yieldUnit`; `moisturePct:null, testWeight:null`) | source-verified |
| Grain-only constants confined to non-flower branch | `#ZONE_SAFE_MOISTURE_PCT` (189) and `#ZONE_CATALOG_MAX_YIELD_BU_AC` (182–186) used only at `harvestZone:1356–1382` (else branch); `#zoneHarvestYieldPerAcre` spoilage is 0 for flowers (1203–1206) | source-verified |
| Integer lot quantity | `harvest.ts#harvestToInventory` lines 843–849 (`Math.round`, safe-integer check) | source-verified |
| Harvest log bushels zero for flowers | `crop-zone-commit.ts:1248–1251` (`unit === 'bu' ? lot.quantity : 0`) | source-verified |
| Mass paths refuse bunches | `flower-enterprise.ts#flowerLotMassPathRefusal`, `FLOWER_BUNCH_ONLY_CODE`; `market-channels.ts` bushel-only gate | source-verified |
| Grade discounts are florist ladder | `flower-contract.ts#FLOWER_GRADES` (33–39), `grade-discounts.ts#GRADE_DISCOUNTS` florist_a/b/c/cull; `harvestZone:1354` uses `GRADE_DISCOUNTS[grade]` | source-verified |

## Complete trace

- **Public tool/action + schema:** `harvest_field` / `createZonedHarvestWorkOrder` have no unit or grade argument; `sell_spot`/`sell_direct`/`florist_direct`/`flower_cull` outlets validate lot unit against crop quote unit.
- **Registration/availability:** market channel entries in `tools/registry/market-channels.ts`, `markets-specialty.ts`.
- **Handler:** `harvestZone` flower branch derives grade from the state-derived `flowerGrade` argument (supplied by `applyZoneDECommit` from `harvestQualityOverlay`), sets `FLOWER_HANDLING_CLASS` on `storageQuality`, calls `harvestToInventory` with bunch unit and null grain fields.
- **Engine mutation:** `zoneHarvestYieldPerAcre` uses `biologicalYield(stand.yieldPotentialPerAcre, cumulativeQuality)`; flower `yieldPotentialPerAcre` is divided by `cutsPerYear` at planting (`crop-zones.ts:570–574`), so a four-cut stand books four fractional-of-annual bunch harvests, not four full ones.
- **Scheduler/Night:** cut labour via `postFlowerCutLabour`; Night flower-quality decay moves on the persisted snapshot, not a re-derived grain moisture.
- **Persisted state/invariants:** `ZoneCommodityLot` extends `InventoryLot` with `fieldId`, `zoneId`, optional `cutNumber`; safe-integer quantity enforced by `harvestToInventory`.
- **Observation/alert:** `get_inventory` and `flowerEnterpriseObservation`/`flowerEnterpriseBudget` report bunch revenue/cost stack.
- **Ledger/NAV:** inventory lot value `quantity × valueCentsPerUnit`; NAV via inventory + zoned growing lines.
- **Exact source symbols:** `crop-zones.ts#harvestZone/#ZoneCommodityLot/#zoneHarvestYieldPerAcre`, `harvest.ts#harvestToInventory`, `flower-contract.ts#FLOWER_SALE_UNIT`, `flower-enterprise.ts#flowerLotMassPathRefusal`.
- **Evidence class:** source-verified. No bushel fallback path found.
