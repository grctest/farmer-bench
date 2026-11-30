# Findings and fixes — flower field zones (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` only (2026-11-30). Open findings are **source-verified**; prior packs are **historical/committed-artifact**. No runtime provider, dispatcher probe, `bun test` or full suite was run. 3 finding(s) remain open; every previously-open finding now closed by current source is listed under **Resolved since the prior audit** with its exact closing symbol.

## Open findings (still present in current source)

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

## Resolved since the prior audit

- **Documented-but-dead land helpers now have callers.** Closed by `parcel-transfers.ts#drainageAssessmentCents/#seedProductionContractCents/#practicePremiumCentsPerAcre, leases.ts#cropShareSettlementCents/#leaseEarlyTerminationCents/#leaseImprovementCompensationCents`; formerly dead helpers are live in observability and lease registries.
- **Lease notice / renewal / renegotiation chain live.** Closed by `lease-engine.ts#LEASE_NOTICE_DAY/#LEASE_INSTALLMENT_DAYS, land-auctions.ts#request_rent_renegotiation, financial-lifecycle.ts#expireRentRenegotiations`; notice, renewal and renegotiation reach production callers.
- **Field status and auction reads expose soil class and parcel features.** Closed by `tools/registry/observability.ts#get_field_status + tools/registry/land-auctions.ts#get_land_auctions`; soilClass and parcelFeatures are published on live reads.
- **Capital gain is a bounded state-derived revaluation.** Closed by `parcel-transfers.ts#revaluedLandQuoteCents live in buy_land / sell_land`; the unbounded year>=1 jump is gone.
- **Financed purchase enforces an LTV minimum down payment.** Closed by `parcel-transfers.ts#PARCEL_MAX_LTV_PCT / #parcelMinimumDownPaymentCents live in registry/leases.ts#buy_land`; a below-floor down payment is clamped and echoed in ignoredArgs.
- **Per-zone stands and zone yield roll-up reach NAV and quality.** Closed by `scoring.ts#computeNav -> realism/zone-nav.ts#zoneCropValues; agronomy.ts#zonedRotationPenaltyFactor; field-zones.ts#withFieldZoneHistories`; zoned stands are priced and rotation penalties are live.

No source, test, catalog, config, prompt or `lat.md/` file was modified during this renewal.
