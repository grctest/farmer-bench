# Findings and fixes — flower field zones

Ranking: Critical 0, High 1, Medium 2, Low 0. Every finding is **source-verified** against current `src/`; none is runtime-probed. No source, test, catalog, config or `lat.md/` file was modified.

## Open findings

### F-07 — Cut lot IDs omit the cut ordinal; non-final cuts skip history and four-cut parity is unenforced [High]

- **Evidence (source-verified):** `crop-zones.ts#harvestZone` mints `lotId = \`L-${input.fieldId}-${input.zoneId}-${stand.cropId}\`` (`:1001`) with no cut ordinal; `ZoneCommodityLot` (`:1003-1029`) carries `fieldId`/`zoneId` but no cut number. For non-final flower cuts, `appendZoneHistory` is skipped (`:1031-1044`, `if (isFlower && !finalFlowerCut) return candidate;`) while `flowerCutting.cutsThisYear` is incremented (`:1069-1072`), so cut 1 and cut 4 in the same zone mint the same lot id and only the final cut writes rotation history. `zone-fanout.ts#planHarvestFanout` (`:190-244`) emits per-zone ok/skip lines with no rule that all zones advance their cut counter together; `advanceAllZones` has no parity guard. Grade rides on the lot snapshot, not its identity, so a cull from one cut cannot be proven distinct from a grade-a lot from another cut of the same zone.
- **Exact fix:** Mint `L-${fieldId}-${zoneId}-${cropId}-cut${n}` using `flowerCutting.cutsThisYear + 1`, add a `cutNumber` field to `ZoneCommodityLot`, call `appendZoneHistory` on every accepted cut, and enforce (or explicitly document) four-cut parity across zones in `planHarvestFanout`/`advanceAllZones`.
- **Symbol targets:** `engine/crop-zones.ts#harvestZone`/`#ZoneCommodityLot`/`#appendZoneHistory`/`#advanceAllZones`; `engine/zone-fanout.ts#planHarvestFanout`.
- **Positive regression scenario:** Cut 1 and cut 2 in one zone mint distinct ids and two history rows with correct grade and cut number; all zones advance together.
- **Negative regression scenario:** A duplicate or forged lot id is rejected with no lot, cash or history write; a lagging zone is surfaced as a skip, never silently advanced.

### F-08 — No flower-cut work-order operation or dedicated crew specialty binding [Medium]

- **Evidence (source-verified):** `scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (`:16-45`) has `harvest` but no `cut_flowers` operation; `scheduler/index.ts#SPECIALTY_FOR_OPERATION` (`:234-254`) maps `harvest` to `machine_operator`, not a flower-cutting crew. A `flower_cutter` machine-capability gate (`scheduler/machine-capability.ts:690`) and flower crop capacity (`scheduler/capacity.ts:100-109`) exist, so the equipment scope is present but the per-cut work-order operation and crew binding are absent.
- **Exact fix:** Add a `cut_flowers` operation to `WORK_ORDER_OPERATIONS`, bind a flower-cutting crew specialty in `SPECIALTY_FOR_OPERATION`, and have `planHarvestFanout` emit one bounded cut order per zone gated on the bloom window.
- **Symbol targets:** `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`; `engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`; `engine/zone-fanout.ts#planHarvestFanout`.
- **Positive regression scenario:** A four-zone field books four cut orders bound to a qualified cutter and crew, each settling its own uniquely identified bunch lot.
- **Negative regression scenario:** A zone without a qualified cutter or outside its cut window is queued with `activate_work_order` and no lot is minted.

### F-11 — Flower zones fall back to generic 1200 GDD / 10 °C instead of published bloom targets [Medium]

- **Evidence (source-verified):** `crop-zones.ts#ZONE_GDD_TARGETS` (`:132-146`) and `#ZONE_GDD_BASE_C` (`:151-165`) list row crops but not `cut_flowers`/`sunflower_flowers`. `plantZone`/`replantZone` use `ZONE_GDD_TARGETS[cropId] ?? 1200` and `ZONE_GDD_BASE_C[cropId] ?? 10` (`:482-483,826`), so flower zones reach `flowering` on a generic target rather than a catalog-published bloom GDD; `advanceAllZones` is live (`agronomy.ts`) but advances the fallback target.
- **Exact fix:** Add `cut_flowers`/`sunflower_flowers` entries to `ZONE_GDD_TARGETS`/`ZONE_GDD_BASE_C` sourced from `catalog/data/crops` (or `varieties.ts`) and remove the silent fallback for flower crops.
- **Symbol targets:** `engine/crop-zones.ts#ZONE_GDD_TARGETS`/`#ZONE_GDD_BASE_C`/`#plantZone`/`#replantZone`/`#advanceAllZones`; `catalog/data/crops`.
- **Positive regression scenario:** Each flower crop reaches `flowering` at its published Celsius GDD and each zone can complete four cuts before frost.
- **Negative regression scenario:** A flower zone at 1200 GDD but below its published target is refused `ZONE_NOT_MATURE`; a missing target is a specific validation error, not a silent 1200 default.

## Now-fixed items (dated Critical findings resolved by current source)

- **FIXED — Flower crops resolve.** `schemas.ts#CROP_IDS:43-59` includes both ids; `FLOWER_CROP_IDS:68`; catalog JSON `crops/cut_flowers.json`, `crops/sunflower_flowers.json`, plus seed/variety/market/equipment entries (**source-verified**).
- **FIXED — Per-zone cut counter and increment on cut.** `flowerCutting` from `flower-contract.ts#createFlowerCuttingState` is persisted in `crop-zones.ts#plantZone` (`:489-512`) and incremented at `:1069-1072` (**source-verified**).
- **FIXED — Bunch/stem units with no bushel fallback.** `harvestZone` uses `FLOWER_SALE_UNIT` and null test weight (`:1001-1006`); `crop-zone-commit.ts:398-405` uses `flowerBunchesToPounds` rather than a ton/bushel fallback (**source-verified**).
- **FIXED — Grade and handling overlay are state-derived.** `crop-zone-commit.ts:352-386` builds `flowerQuality`/grade from the harvest quality overlay, not work-order arguments (**source-verified**).
- **FIXED — Zoned stands reach NAV and observation.** `scoring.ts:1103` → `zone-nav.ts#zoneCropValues`; `zoneBriefingAlerts` live at `observe-views.ts:2655` (**source-verified**).
- **FIXED — Land/lease helpers and status reads cited in the older pack are live** (`observability.ts:552-560`, `leases.ts:1383,1598,1612`, `land-auctions.ts:582`) (**source-verified**).

No runtime path was probed; classifications are **source-verified** unless noted **historical**.
