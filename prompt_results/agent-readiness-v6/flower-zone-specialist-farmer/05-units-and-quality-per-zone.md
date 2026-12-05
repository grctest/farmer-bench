# 96 Stage 5 — Units and quality per zone

| Gate | Evidence |
|---|---|
| Unit | Flower zone lots mint `unit: FLOWER_SALE_UNIT` (`crop-zones.ts:1119`), never `stand.yieldUnit`; grain zones keep catalog unit. Mass paths convert via `flowerBunchesToPounds` at commit (`crop-zone-commit.ts:426-434`) — no bu fallback. |
| Quality | Flower zone harvest **requires** state-derived grade+snapshot: `FLOWER_QUALITY_MISSING` otherwise (`crop-zones.ts:1041-1053`); grade from `harvestQualityOverlay` at commit (`crop-zone-commit.ts:371-392`), fail-closed if overlay missing. |
| Factors | `fieldZonesYieldFactor` (`field-zones.ts:174`) consumers: describe (`:556`) and zone NAV (`realism/zone-nav.ts:70`); `dailyQualityProduct` (`phenology.ts:727`, caller `:688`) folds per-zone daily quality; `withStandTelemetry` (`crop-zones.ts:1517+`) writes stand telemetry. |
| Grade on lot | Persisted lot keeps `grade` (florist ladder) + `storageQuality.flowerQuality` (`crop-zone-commit.ts:455-464`) — quality survives; **zone attribution does not** (ZO-A). |

**Stage verdict: Partial** — unit/quality per zone correct at mint; zone attribution lost after commit.
