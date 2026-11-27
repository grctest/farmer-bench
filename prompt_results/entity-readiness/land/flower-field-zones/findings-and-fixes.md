# Findings and fixes — flower field zones
Ranking: Critical 0, High 1, Medium 1, Low 1. Every finding is source-verified; none runtime-probed. No source, test, catalog, config or `lat.md/` file was modified.
### F-07 — Flower zone lot ids omit the cut ordinal; per-cut history and cross-zone parity are absent [High]

- **Evidence (source-verified):** CROP_IDS now contains cut_flowers and sunflower_flowers (schemas.ts:59-60), createFlowerCuttingState persists cutsThisYear, and harvestZone increments it (crop-zones.ts:1068-1071) with bunch units. BUT harvestZone mints lotId `L-${fieldId}-${zoneId}-${cropId}` (line 995) with no cut number, ZoneCommodityLot carries no cut field, appendZoneHistory is skipped for non-final cuts (line 1031), and planHarvestFanout books per-zone skips rather than enforcing a documented four-cut parity. The dated audit's 'no flowers/counters/bunches' premise is stale; the remaining gap is identity and parity.

- **Exact fix:** Include the cut ordinal in the minted lot id and on ZoneCommodityLot, write one history entry per accepted cut, and enforce or explicitly document the parity rule in planHarvestFanout.

- **Symbol targets:** engine/crop-zones.ts#harvestZone/#ZoneCommodityLot/#appendZoneHistory; engine/zone-fanout.ts#planHarvestFanout

- **Positive regression scenario:** Cut 1 and cut 2 in one zone mint distinct ids and two history rows with the correct grade and cut number.

- **Negative regression scenario:** A duplicate or forged lot id is rejected with no lot, cash or history write; a lagging zone is surfaced as a skip, never silently advanced.


### F-08 — There is no flower-cut work-order operation or crew specialty binding [Medium]

- **Evidence (source-verified):** WORK_ORDER_OPERATIONS (scheduler/work-orders.ts:16-45) has `harvest` but no `cut_flowers`; SPECIALTY_FOR_OPERATION (scheduler/index.ts:234-254) maps harvest to machine_operator, not a flower-cutting crew. The catalog does carry a `cut_flowers` capability and crop scope on the flower cutter (equipment.json:758-759), so the crop-specific operation and binding are absent rather than the equipment.

- **Exact fix:** Add a `cut_flowers` operation, map it to the flower-cutting crew specialty, and have planHarvestFanout emit one bounded cut order per zone with a bloom-window gate.

- **Symbol targets:** engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS; engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION

- **Positive regression scenario:** A four-zone field books four cut orders bound to a qualified cutter and crew, each settling its own bunch lot.

- **Negative regression scenario:** A zone without a qualified cutter or outside its cut window is queued with activate_work_order and no lot is minted.


### F-10 — Dated audit findings in these folders assert dead helpers and missing observation that current source disproves [Low]

- **Evidence (source-verified):** The Nov-26 audit packs recorded drainageAssessmentCents/seedProductionContractCents/practicePremiumCentsPerAcre, cropShareSettlementCents, leaseEarlyTerminationCents and leaseImprovementCompensationCents as dead, and said get_field_status/get_land_auctions omit parcel features and soil class. Current source shows live callers at observability.ts:545-557 and leases.ts:1363/1578/1592, and soilClass/parcelFeatures at observability.ts:529-544 and land-auctions.ts:187-198. Those findings are historical, not current.

- **Exact fix:** No source fix. Regenerate or annotate the dated packs so readers do not grade fixed behavior as an open defect.

- **Symbol targets:** tools/registry/observability.ts; tools/registry/leases.ts; tools/registry/land-auctions.ts

- **Positive regression scenario:** A current re-audit marks those items FIXED with the exact live caller lines.

- **Negative regression scenario:** A regression that removes any of those callers re-opens the finding; absence of the caller in a dated pack is not evidence of absence in current source.

