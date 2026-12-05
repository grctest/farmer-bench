# Stage 1 — Orientation (storage)

Tools: `get_storage_status` (observability.ts:223-339+, order 1.4, phase `*`, readOnly), `get_infrastructure_status` (infrastructure.ts:359), `get_bin_safety_status` (:449). Helper: engine/drying.ts#grainStorageRiskReadout:1340.

| Element | Evidence (source-verified) |
|---|---|
| Tool/schema | get_storage_status: optional lotId (UNKNOWN_LOT if absent :240-242), caller grainTemperatureC echoed ignoredArgs (:335-337); equilibrium from seeded dailyWeather avg temp/RH with fallback 20C/65% (:243-259) — not caller weather (storageAirForDay also ignores overrides, storage-logistics.ts:276-310) |
| Registration | phase `*` all reads; provider-visible |
| Handler | preSaleStorageRiskView per lot (moisture, wet clock, mycotoxin, heating, spoilage) + rootHoldingWindowStatus alerts (:260-298) + flower lots; bin_prep_status via manage_storage (storage.ts:675-709) exposes prep stamp/baited/stampMatchesYear + storagePestExposure |
| Mutation | None (reads); get_storage_status returns same state |
| Night caller | createMarketSystem Night refreshes coStoredMateRiskIndexes (applyCoStoredRiskIndexesNight, lat crop-operations.md) and grain risk; infrastructure Night rolls failures (advanceInfrastructureNight) |
| Persisted | lot.moisturePct, wetHoldingHours/Limit, storageQuality{storageLossPct,handlingClass}, structure.capacity/capacityUnit/failed link |
| Observation | heating alert enablingTool manage_storage (observe-views-slices.ts:205-206); failed assets named with repair tool (infrastructure.ts:375-377) |
| Ledger/NAV | n/a |
| file:symbol | observability.ts#getStorageStatus; drying.ts#grainStorageRiskReadout; storage-logistics.ts#storageAirForDay |
| Evidence | source-verified |
| **Gate verdict** | **Pass (source)** — prep state, clocks, heating/mycotoxin, capacity, failed assets and enabling tools all disclosed; prep *freshness remaining* published via binPrepFreshDaysRemaining (storage-logistics.ts:705-735) though not in bin_prep_status payload (Low, see findings) |
