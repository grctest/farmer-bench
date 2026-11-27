# Verification record — `domestic_well`

## Constraints honored

- Design docs read directly (non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md`); no prior audit folder used for status; only batch-047 folders written.
- Not run: `bun test`, full check chain, dispatcher/provider probe, live model. Runtime behavior **not re-probed**.
- Not modified: `src/`, `tests/`, catalogs, config, `lat.md/`, golden artifacts, other audit folders.

## Symbol existence check (source-verified)

| Cited symbol / name | Status | Location |
|---|---|---|
| `domestic_well` catalog row (150 LPM, 25 ML, 92%, 1.8 kWh/ML, 12¢) | present | `catalog/data/water/water.json:5–14` |
| `loadWaterCatalog`, `parseWaterCatalog` duplicate guard | present | `catalog/water.ts:10/17–33` |
| `waterSourceById`, `waterSourceReliableFlowLpm`, `waterSourceDroughtAvailability`, `waterSourceCostCents`, `selectWaterSource` | present | `catalog/water.ts:41/49/63/82/118` |
| `acquireWaterRight`, `wellCapacityMm`, `checkIrrigationFeasibility`, `irrigationVolumeLitres`, `irrigationEnergyCostCents`, `irrigationStageWeight`, `irrigationWindowAdvice` | present | `engine/water-rights.ts:209/270/360/492/518/557/581` |
| `frostPlantingGate`, `frostProtectionOutcome`, `winterisationStatus`, `burstPipeOutcome`, `fieldWaterSetbackCheck`, `fieldWaterBudgetView` | present | `water-rights.ts:902/1007/677/709/1035/1417` |
| `setVariableIrrigation`, `sensorIrrigationAdvice`, `advanceWaterOpsNight`, `waterToolEntries` | present | `variable-irrigation.ts:138`; `sensor-irrigation.ts:65`; `water-operations.ts`; `tools/registry/water.ts:99` |
| `tileDrainageForSoilWater`, `runTick`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants` | present | `tile-drainage.ts`; `tick.ts`; `observe.ts`; `ledger.ts`; `state/invariants.ts` |
| `BURST_PIPE_REPAIR_COST_CENTS = 65,000`, `WINTERISATION_DEADLINE_DAY = 280` | present | `water-rights.ts:659/645` |
| `fieldWaterBudgetView` live caller | present (stale prompt note) | `tools/registry/observability.ts:560` |
| `applyWinteriseCompletion` live callers | present (stale prompt note) | `crop-completion.ts:2668`; `registry-work-orders.ts:1993` |
| Setback distance producer on irrigation path | **absent** (DW-01) | `water-rights.ts:1186–1199` |
| Right NAV basis tied to purchase price | **absent** (DW-02) | `scoring.ts:242–245` |

## Evidence classes

- **source-verified**: every symbol row and gap above.
- **committed-artifact**: design docs/CHANGELOG as dated intent.
- **runtime-probed**: none.
- **historical**: prior stage-doc claims overridden by `findings-and-fixes.md`.

## Arithmetic sanity (source-derived, not runtime)

- `waterSourceReliableFlowLpm = min(1, 0.92) × 150 = 138 LPM`; drought at severity 1 gives `138 × 0.75 = 103.5 LPM` deliverable.
- `wellCapacityMm` at 40 acres, severity 0: `150 × 1,440 × 1 × 1 / (40 × 4,046.8564224) ≈ 1.335 mm/day`.
- Purchase for 40 acres/1 year: `25×2,500 + 150×100 + 40×1,000 = 102,000¢`; NAV residual `40×1,000 = 40,000¢` (DW-02).
- No fixed-seed 365-day run, drought probe or second-season replay was executed; terminal economics are **not verifiable**.
