# Stage 6 — Quality aging

| Element | Evidence (source-verified) |
|---|---|
| Night writers (one per lot class) | Grain/oilseed: market-system Night shrink + grainGradeAfterAging (markets.ts:1029) using storageLossPct + shrink share (:591-599 market-system). Root/forage/flower: advanceStoredCropQuality (crop-quality.ts:1218+) in agronomy Night — market-system explicitly skips root lots to avoid double writer (market-system.ts:491-499). Flower branch monotonic downgrade with lastFlowerDecayOrdinal guard (crop-quality.ts:1243-1320) |
| advanceStoredCropQuality | Requires storageQuality.storability+storedYear/Day stamps else lot unchanged (:1322-1329); elapsed days from ordinal; forage bands, root rot by clamp condition multiplier (lat crop-quality), sucrose decay etc. (lat crops.md:57 single nightly writer, cumulative cap 0.95) |
| Elevator grade after storage | settlementGradeAfterStorage (elevator.ts:1204) + elevatorMoistureDisposition (:394) + inspectionDefectReveal (:775) price dockage/drying credit at settlement; buildSettlementTicket is live path (lat marketing-channels.md:69), elevatorSettlementCents advisory legacy |
| Root conversions | rootQuantityCwt (storage-logistics.ts:142) cwt↔unit; binSpoilageLossByUnit converts to cwt and back (:1265-1286); store_root_crop capacity in cwt/tons (storage.ts:2146+) — no bushel/root mixing in grain bin path (capacityUnit checks) |
| Duplicate grade writes | Grain grade written by market Night (aging) and by aerateGrainLot (grainGradeAfterDrying) — different events, both state-derived; sale reads persisted grade via effectiveGradeForLot (drying.ts, mycotoxin/DON floor) |
| Persisted | lot.grade, storageQuality.storageLossPct/stored ordinal; quantity shrinks in own unit |
| Observation | get_storage_status root window exceeded alert; grain risk readout sample-grade suspicion at mycotoxin threshold 50 |
| Ledger/NAV | Shrink value via storage-loss ledger in Night; grade affects sale price, not NAV directly until sale |
| file:symbol | crop-quality.ts#advanceStoredCropQuality; markets.ts#grainGradeAfterAging; elevator.ts#settlementGradeAfterStorage/#elevatorMoistureDisposition/#inspectionDefectReveal; drying.ts#effectiveGradeForLot |
| Evidence | source-verified |
| **Gate verdict** | **Partial→Pass** — writer split is deliberate and guarded (root skip in market-system); residual risk: grainGradeAfterAging and settlementGradeAfterStorage both consume storageLossPct — if both fire same tick at sale+night ordering could double-downgrade (source-order not runtime-probed; flagged Low) |
