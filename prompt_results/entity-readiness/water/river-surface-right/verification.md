# Verification record — `river_surface_right`

## Constraints honored

- Design docs read directly (non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md`); no prior audit folder used for status; only batch-047 folders written.
- Not run: `bun test`, full check chain, dispatcher/provider probe, live model. Runtime behavior **not re-probed**.
- Not modified: `src/`, `tests/`, catalogs, config, `lat.md/`, golden artifacts, other audit folders.

## Symbol existence check (source-verified)

| Cited symbol / name | Status | Location |
|---|---|---|
| `river_surface_right` catalog row (420 LPM, 80 ML, 75%, 0.9 kWh/ML, 11¢) | present | `catalog/data/water/water.json:16–25` |
| `loadWaterCatalog`, `parseWaterCatalog`, `waterSourceById`, `waterSourceReliableFlowLpm` | present | `catalog/water.ts:10/17/41/49` |
| `waterSourceDroughtAvailability` surface cutoff `0.35+(1−reliability)×0.5` | present | `catalog/water.ts:76–78` |
| `waterSourceCostCents`, `selectWaterSource` | present | `catalog/water.ts:82/118` |
| `acquireWaterRight`, `wellCapacityMm`, `checkIrrigationFeasibility`, `irrigationVolumeLitres`, `irrigationEnergyCostCents`, `irrigationStageWeight`, `irrigationWindowAdvice` | present | `engine/water-rights.ts:209/270/360/492/518/557/581` |
| `frostPlantingGate`, `frostProtectionOutcome`, `winterisationStatus`, `burstPipeOutcome`, `fieldWaterSetbackCheck`, `fieldWaterBudgetView` | present | `water-rights.ts:902/1007/677/709/1035/1417` |
| `setVariableIrrigation`, `sensorIrrigationAdvice`, `advanceWaterOpsNight`, `waterToolEntries` | present | `variable-irrigation.ts:138`; `sensor-irrigation.ts:65`; `water-operations.ts`; `tools/registry/water.ts:99` |
| `tileDrainageForSoilWater`, `runTick`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants` | present | named files |
| `BURST_PIPE_REPAIR_COST_CENTS = 65,000`, `BURST_REPAIR_WINDOW_DAYS = 21`, `WINTERISATION_DEADLINE_DAY = 280` | present | `water-rights.ts:659/662/645` |
| `fieldWaterBudgetView` live caller | present (stale prompt note) | `tools/registry/observability.ts:560` |
| Setback distance producer on irrigation path | **absent** (RW-01) | `water-rights.ts:1186–1199` |
| Right NAV basis tied to purchase price | **absent** (RW-02) | `scoring.ts:242–245` |
| Amortised purchase cost in `get_water_status` | **absent** (RW-03) | `tools/registry/water.ts:161` |

## Evidence classes

- **source-verified**: every symbol row and arithmetic above.
- **committed-artifact**: design docs/CHANGELOG as dated intent.
- **runtime-probed**: none.
- **historical**: prior stage-doc claims overridden by `findings-and-fixes.md`.

## Arithmetic sanity (source-derived, not runtime)

- Reliable flow `420 × 0.75 = 315 LPM`; at drought severity 0.4 availability `1 − 0.4/0.475 ≈ 0.158`, daily capacity ≈ 50 LPM; at severity ≥0.475 availability 0 and `buy_water_right` rejects.
- Energy cost `0.9 kWh/ML × 11¢ = 9.9¢/ML` vs well `1.8 × 12 = 21.6¢/ML`; surface is cheaper at zero drought and filtered out under severe drought.
- Purchase for 40 acres/1 year `80×2,500 + 420×100 + 40×1,000 = 242,000¢`; NAV residual `40×1,000 = 40,000¢` (RW-02).
- No fixed-seed 365-day run, drought probe or second-season replay was executed; terminal economics are **not verifiable**.
