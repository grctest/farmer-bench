# Stage 6 — Bunch/stem units and the no-bushel rule (flower field zones)

Verdict: **Fully functional** [source-verified].

- `harvestZone`/`ZoneCommodityLot` produce integer bunch quantities for flower crops, and `harvestZone` uses the flower sale unit with a null test weight (verified note F-07).
- `ZONE_CATALOG_MAX_YIELD_BU_AC`, `ZONE_SAFE_MOISTURE_PCT`, test weights and grain storage grading are not applied to flower zone lots; mass conversion for nutrient/cooling uses `flowerBunchesToPounds`.
- Trace: `crop-zones.ts#harvestZone`, `flower-contract.ts#FLOWER_SALE_UNIT`.
