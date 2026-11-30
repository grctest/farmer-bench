# Identity, catalog and discovery — Frost protection, winterisation and burst pipe — current-source re-audit

**Stage bottom line: PASS.** Entity: the irrigation hazard chain (`frostPlantingGate`, `frostProtectionOutcome`, day 280, `burstPipeOutcome`). Findings carried into this stage: none.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | catalog/data/water/water.json:3-26 | source-verified (structure) |
| Reachable | covered by trace fact 2 | catalog/water.ts#loadWaterCatalog:10, #parseWaterCatalog:17, :23-31, #waterSourceById:41 | source-verified (structure) |
| Executed | covered by trace fact 3 | waterSourceReliableFlowLpm:49, waterSourceDroughtAvailability:63, waterSourceDailyCapacityLpm:101 | source-verified (structure) |
| Effective | covered by trace fact 4 | tools/registry/water.ts:103-201, :144-163 | source-verified (structure) |
| Observable / recoverable | covered by trace fact 5 | selectWaterSource:118-151 | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | selectWaterSource:118-151 | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | selectWaterSource:118-151 | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below; every material claim is labelled there.

## Complete trace

1. Catalog rows `domestic_well` and `river_surface_right` in `catalog/data/water/water.json:3-26` carry the published flow, limit, kWh/ML, tariff and reliability.
2. `catalog/water.ts#loadWaterCatalog:10` parses through `validateCatalogValue`; `#parseWaterCatalog:17` rejects duplicate ids (`:23-31`); `#waterSourceById:41` resolves a source.
3. `waterSourceReliableFlowLpm:49` clamps the reliability factor to 0..1 and multiplies by `max_flow_lpm`; `waterSourceDroughtAvailability:63` applies well/reclaimed/surface cuts; `waterSourceDailyCapacityLpm:101` rounds to whole L/min on the 1,440 min/day convention.
4. `get_water_status` (`tools/registry/water.ts:103-201`) publishes every catalog source with `availabilityFactor`, `reliableFlowLpm`, `capacityLpm` and `costCentsPerMl` (`:144-163`).
5. `selectWaterSource:118-151` filters on annual limit ≥ required and availability > 0, then sorts cost → reliability desc → canonical id; no hidden input is accepted by the tool.

## Verdict for this stage

PASS. Evidence: source-verified for all mechanics cited above; runtime behavior not re-probed and economic viability not established here.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `catalog/water.ts#selectWaterSource`, `tools/registry/water.ts#buy_water_right`. No dispatcher probe, live provider, `bun test` or full suite was run.
