# Findings and fixes — flower field zones (`flower_field_zones`)
Ranking: Critical 0, High 1, Medium 2, Low 0.
Every finding is **source-verified** against current `src/`; none is runtime-probed. No source, test, catalog, config or `lat.md/` file was modified.

## Now-fixed items (dated findings resolved by current source)
### FIXED — Documented-but-dead land-rights/crop-share/lease helpers now have production callers
- **Evidence (source-verified):** `drainageAssessmentCents`/`seedProductionContractCents`/`practicePremiumCentsPerAcre` are live at `observability.ts:552-560`; `cropShareSettlementCents` at `leases.ts:1363`; `leaseEarlyTerminationCents`/`leaseImprovementCompensationCents` at `leases.ts:1578/1592`. The dated "dead helper" claim is false in current source (advisory vs settlement is the residual issue, F-03).
- **Classification:** source-verified. No source fix required; dated packs must be regenerated, not re-graded as open defects.

### FIXED — Lease notice/renewal/renegotiation chain is live, not silent
- **Evidence (source-verified):** `request_rent_renegotiation` lives at `land-auctions.ts:582-634` via `lease-engine.ts#renegotiateLeaseRent`; `expireRentRenegotiations` is live via `financial-lifecycle.ts:343`; `settleDueCropShare`/`renewLeasesOnNoticeDay` via `lending-night.ts:128-129`; `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` are called by `lease-engine.ts:1193/1240`; `LEASE_NOTICE_DAY=185`, `LEASE_INSTALLMENT_DAYS=[1,215]` (`lease-engine.ts:27,30`).
- **Classification:** source-verified. No source fix required; dated packs must be regenerated, not re-graded as open defects.

### FIXED — Field status and auction reads expose soil class and parcel features
- **Evidence (source-verified):** `observability.ts#get_field_status` publishes `soilClass` (535), `parcelFeatures` with `programEligible`/`floodRisk` (539-549), `trafficabilityReason` (570), `erosionLossKgHa` (606), `fieldHistory` last four (975); `land-auctions.ts:187-198` publishes `soilClass`/`parcelFeatures`/`engineReserveCentsPerAcre`. The dated "omits soil class/features" claim is resolved.
- **Classification:** source-verified. No source fix required; dated packs must be regenerated, not re-graded as open defects.

### FIXED — Zoned fields now reach NAV through per-zone stands
- **Evidence (source-verified):** `scoring.ts#cropAssetValues:1103` calls `zoneCropValues`, which sums `zone.cropStand` values under `realism_v1` and returns null on zone-less standard fields; `zoneBriefingAlerts` is live via `observe-views.ts:2914`. The dated "zones never reach NAV" claim is resolved (residual roll-up note F-05).
- **Classification:** source-verified. No source fix required; dated packs must be regenerated, not re-graded as open defects.

### FIXED — Flower crops, cut counters and bunch units are implemented
- **Evidence (source-verified):** `schemas.ts#CROP_IDS:59-60`, `FLOWER_CROP_IDS:68`, `flower-contract.ts#createFlowerCuttingState:162`, `crop-zones.ts#harvestZone:1000-1006` (FLOWER_SALE_UNIT, null test weight) and `markets.ts:217` — the dated Critical "absence" premise is resolved.
- **Classification:** source-verified. No source fix required; dated packs must be regenerated, not re-graded as open defects.

## Open findings
### F-07 — Flower-zone cut lots reuse one id across cuts; no per-cut history and no enforced four-cut parity [High]
- **Evidence (source-verified):** Flower crops and cut counters are now live (`schemas.ts#CROP_IDS:59-60`, `flower-contract.ts#createFlowerCuttingState:162`, `crop-zones.ts#harvestZone:1070` increments `cutsThisYear`). BUT `harvestZone` mints `lotId = L-${fieldId}-${zoneId}-${cropId}` (line 995) with no cut ordinal, `ZoneCommodityLot` (1020-1024) carries no cut number, `appendZoneHistory` is skipped for non-final cuts (line 1031 `if (isFlower && !finalFlowerCut) return candidate;`) so only the last cut writes history, and `zone-fanout.ts#planHarvestFanout` (190-244) returns per-zone ok/skip lines with no rule that all zones advance their cut counter together. Because the id omits the cut ordinal, cut 1 and cut 4 in the same zone mint the same id, so per-cut provenance and duplicate/lot-id uniqueness are lost; the grade rides only on the lot's snapshot, not its identity.
- **Exact fix:** Mint `L-${fieldId}-${zoneId}-${cropId}-cut${n}`, add `cutNumber` to `ZoneCommodityLot`, call `appendZoneHistory` on every accepted cut, and enforce (or explicitly document) four-cut parity in `planHarvestFanout`/`advanceAllZones`.
- **Symbol targets:** engine/crop-zones.ts#harvestZone/#ZoneCommodityLot/#appendZoneHistory; engine/zone-fanout.ts#planHarvestFanout; engine/crop-zones.ts#advanceAllZones
- **Positive regression scenario:** Cut 1 and cut 2 in one zone mint distinct ids and two history rows with the correct grade and cut number; all zones advance together.
- **Negative regression scenario:** A duplicate/forged lot id is rejected with no lot, cash or history write; a lagging zone is surfaced as a skip, never silently advanced.

### F-08 — No flower-cut work-order operation or dedicated crew specialty binding [Medium]
- **Evidence (source-verified):** `scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (16-45) has `harvest` but no `cut_flowers`; `scheduler/index.ts#SPECIALTY_FOR_OPERATION` (234-254) maps harvest to `machine_operator`, not a flower-cutting crew. A machine-capability gate for `flower_cutter` exists (`scheduler/machine-capability.ts:690`) and `scheduler/capacity.ts:100-109` carries flower crop capacity, so the equipment scope is present but the per-cut work-order operation/crew binding is absent.
- **Exact fix:** Add a `cut_flowers` operation to `WORK_ORDER_OPERATIONS`, map it to the flower-cutting crew specialty in `SPECIALTY_FOR_OPERATION`, and have `planHarvestFanout` emit one bounded cut order per zone with a bloom-window gate.
- **Symbol targets:** engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS; engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION; engine/zone-fanout.ts#planHarvestFanout
- **Positive regression scenario:** A four-zone field books four cut orders bound to a qualified cutter and crew, each settling its own uniquely identified bunch lot.
- **Negative regression scenario:** A zone without a qualified cutter or outside its cut window is queued with `activate_work_order` and no lot is minted.

### F-11 — Flower zones fall back to a generic 1200 GDD / 10 °C base instead of published per-crop bloom targets [Medium]
- **Evidence (source-verified):** `crop-zones.ts#ZONE_GDD_TARGETS` (130-146) and `#ZONE_GDD_BASE_C` (149-165) list row crops but not `cut_flowers` or `sunflower_flowers`. `plantZone`/`replantZone` use `ZONE_GDD_TARGETS[cropId] ?? 1200` and `ZONE_GDD_BASE_C[cropId] ?? 10` (480-481,824), so flower zones reach `flowering` on a generic target rather than a catalog-published bloom GDD; `advanceAllZones` is live (`agronomy.ts:1570`) but advances the fallback target. The four-cut parity therefore runs on an uncalibrated thermal clock.
- **Exact fix:** Add `cut_flowers` and `sunflower_flowers` entries to `ZONE_GDD_TARGETS`/`ZONE_GDD_BASE_C` sourced from `catalog/data/crops` (or `varieties.ts`) and remove the silent fallback for flower crops.
- **Symbol targets:** engine/crop-zones.ts#ZONE_GDD_TARGETS/#ZONE_GDD_BASE_C/#plantZone/#advanceAllZones; catalog/data/crops
- **Positive regression scenario:** Each flower crop reaches `flowering` at its published Celsius GDD and each zone can complete four cuts before the frost deadline.
- **Negative regression scenario:** A flower zone at 1200 GDD but below its published target is refused as `ZONE_NOT_MATURE`; a missing crop target is a specific validation error, not a silent 1200 default.
