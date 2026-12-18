# Gate 7 — Recoverable at real cost

**Verdict: Partially functional.** Hive hire, irrigation/N, reseed/replant, cooler build/repair,
`hold_flowers`, florist settlement and cull disposal are all reachable, bounded and charged once.
The two problems are that re-cooling has no quality benefit on the dominant unheld path (F1) and
that the enabling hints to recover from a cooler alert send the agent to a tool that refuses
flower lots (F4/F14).

## Recovery action inventory

| Recovery | Public action + schema | Cost charged once | Bounded / once-only | Residual damage | Exact symbol | Evidence |
|---|---|---|---|---|---|---|
| Hire hive | `manage_bees place`/contract; apiary `establish` debits 25,000¢/hive; contract fee 6,500–9,000¢/colony (midpoint 7,750¢) at settlement | hive value + contract fee | deposit/settlement once keys (`pollinationSettlementOnceKey`, `pollinationDepositRefundOnceKey`) | raises future bloom quality only; already-cut lots unchanged | `bees.ts:1695-1921`, `calibrated-livestock.ts:515,553-554` | source-verified |
| Irrigate / N | `water` tools / `apply_manure` order 19 / fertilize work order 15–16.5 | water energy + input debit | per-tick/per-order charges | soil water/N restored; quality already lost is not restored | `agronomy-field-weather.ts`, `crop-nutrients.ts:264-272`, `yield.ts:219-293` | source-verified |
| Reseed / replant | terminate failed stand then `create_planting_work_order` | seed 18,000/ac + delivery | one planting per field/crop-year guard | fresh GDD cycle and `cutsThisYear:0`; prior history survives | `registry-work-order-harvest.ts:268-277`, `crop-completion.ts#applyPlantCompletion` | source-verified |
| Build cooler | `build_structure {structureKind:'flower_cooler'}` → `buildFlowerCoolerStructure` | 400,000¢ cash → structures ledger, 24 owner hours, 2,400-bunch capacity | duplicate id refused | **NAV double count of 500,000¢ (F8)** | `infrastructure-assets.ts#buildFlowerCoolerStructure`, `registry/structures.ts#structuresToolEntries` | source-verified |
| Repair cooler | `repair_structure` / `repair_infrastructure_asset` | repair-cost basis (60,000¢ = 15 % of capital for the flower cooler) | once per repair work order | restores serviceability; does not restore lost vase life | `infrastructure-assets.ts:621`, `:1537-1653` | source-verified |
| Re-cool held lot | `manage_storage {action:'hold_flowers', lotId}` → `holdFlowers` | cooler operating 1,710¢/day once per structure/day | capacity gate; already-held lot is a no-op re-stamp | slows further decay — but only if the lot is linked; **unheld lots already decay at the cooler rate, so no benefit (F1)** | `storage.ts#holdFlowers:1758-1844`, `crop-quality.ts#advanceStoredCropQuality:1296-1333` | source-verified |
| Florist settlement | `settle_florist_demand {cropId, quantity}` | no extra fee; one cash/crop_sales posting | once-key `${year}:${cropId}:${day}`, cap 120–480 | leftover supply relabelled cull with stale book value (F7) | `flower-enterprise.ts#settleFloristDemand:470-671` | source-verified |
| Accepted cull / disposal | `sell_direct` forced-sale or community/value-added disposal → `disposeFlowerLot` | 25¢/bunch to `losses`/`cash` | once per lot/quantity; missing lot → `NO_SUCH_LOT` | lot removed; no revenue minted | `flower-enterprise.ts#disposeFlowerLot:680-745`, `market-channels.ts:209-249` | source-verified |
| Winterise / frost guard | `winterise` / frost override at harvest/plant gate | work-order cost / override warning | once per year/day | hardiness 2 °C provisional; override accepts bounded quality risk | `water-rights.ts#winteriseField:1248-1253`, `weather.ts#frostHarvestGate` | source-verified |

## Gate tuple

- **Public tool/action + schema:** `manage_bees`, `apply_manure`, `create_planting_work_order`, `build_structure`, `repair_structure`, `manage_storage action=hold_flowers`, `settle_florist_demand`, `sell_direct`/forced-sale disposal.
- **Registration/availability:** apiary/field-work/operations/storage/markets domain predicates; `build_structure` requires cash; `hold_flowers` requires a serviceable cooler and capacity.
- **Handler:** engine helpers above; handlers never post money directly.
- **Engine mutation:** ledger debits/credits, inventory removal, structure/asset state, settlement records.
- **Scheduler/Night caller:** `postFlowerCoolerOperatingCost` once/day; pollination contract settlement at Night.
- **Persisted state:** ledger, inventory, structures/assets, `flowerDemand.settlements`.
- **Observation/alert:** build/repair enabling tools on `COOLING_REQUIRED`; `QUALITY_REFUSED` → `sell_direct`; expiry notices.
- **Recovery action:** as tabulated.
- **Buyer/disposal gate:** cull-only or paid disposal for refused lots; no free full-grade restoration anywhere.
- **Ledger/NAV settlement:** every recovery posts exactly once with provenance; the cooler NAV double count (F8) is the exception.
- **Exact symbol:** `infrastructure-assets.ts#buildFlowerCoolerStructure`, `storage.ts#holdFlowers`, `flower-enterprise.ts#disposeFlowerLot`, `bees.ts#pollinationFactor`.
- **Evidence:** source-verified.

**Conclusion:** Recovery paths exist and are charged, but F1 removes the benefit of re-cooling and
F4/F14 block following the published hints; F8 misprices the cooler.
