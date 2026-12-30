# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree. **No runtime probe, `bun test`, full check chain or live model provider was run.** All claims below are `source-verified`.

## Design docs read first

`lat.md/`: machinery-labor.md, catalog-domains.md, catalog.md, catalog-loaders.md, simulation.md, scheduler.md, crop-operations.md, compliance-trade.md, weather.md, land-water.md, finance.md, finance-night.md, scoring.md, tool-catalog.md, tool-domains.md, tool-plumbing.md, core-primitives.md, state-model.md, invariants.md, tools.md. Plus root `README.md` and `CHANGELOG.md`.

## Key source anchors (all `source-verified`)

| Symbol | File | Exported | Live caller |
|---|---|---|---|
| `parseEquipmentCatalog` / `EQUIPMENT_OPERATIONS` / `validateMachine` | catalog/equipment.ts | yes | loader + tests |
| `sprayer_self_propelled` catalog row | catalog/data/equipment.json | n/a | `loadEquipmentCatalog` |
| `applyMachineWear` / `weatherWearMultiplier` / `terrainFuelUplift` | engine/machinery.ts | yes | machinery-system night wear |
| `breakdownHazard` / `machineBreakdownProbability` / `rollBreakdown` | engine/machinery.ts | yes | machinery-system |
| `machineGrounded` / `GROUNDED_CONDITION` | engine/machinery.ts | yes | capability verdict, capacity, machinery-system |
| `machineFuelBurnL` / `fuelBurnAgainstReserve` / `FUEL_TANK_RESERVE_L` | engine/machinery.ts | yes | machinery-system, refuel |
| `machineHoursUntilService` / `MACHINE_SERVICE_INTERVAL_HOURS` / `MACHINE_SERVICE_DISTANCE_KM` | engine/machinery.ts | yes | capability verdict, machinery-system, status |
| `machineMaintenanceCostCents` | engine/machinery.ts | yes | `runScheduledMaintenance` |
| `calibrationOverdue` / `CALIBRATION_KINDS` / `CALIBRATION_INTERVAL_DAYS` | engine/calibration.ts | yes | calibrate tool, calibration consequences, status |
| `sprayerOverapplyPct` / `overlapWastePct` / `UNCALIBRATED_SPRAY_OVERAPPLY_PCT` / `LAPSED_OVERLAP_WASTE_PCT` | engine/calibration.ts | yes | `applyCalibrationConsequences`, `applySprayWorkOrderCore` |
| `applyCalibrationConsequences` (module-internal) | engine/machinery-system.ts | no | `createMachinerySystem` |
| `COLD_WEAR_MULTIPLIER` / `COLD_START_UPSET_PCT` / `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` | engine/machinery.ts | yes | machinery-system wear / cold exposure |
| `coldStartFailureRisk` / `sprayerWaterFreezeRisk` / `machineColdExposureLossPct` | engine/machinery.ts | yes | capability verdict, machinery-system |
| `applyMachineLayUp` / `runScheduledMaintenance` / `applyMachineOdometer` (module-internal) | engine/machinery-system.ts | no | `createMachinerySystem` |
| `MACHINE_LAY_UP_COST_CENTS` | engine/machinery-system.ts | yes | lay_up_machine, applyMachineLayUp |
| `buyMachine` / `sellMachine` / `leaseMachineCostCents` | engine/equipment-acquisition.ts | yes | buy/sell/lease handlers |
| `repairDowntimeDays` / `repairPartsDelayDays` / `REPAIR_EXPRESS_MULTIPLIER` | engine/machinery.ts | yes | repair handler, `machineRepairQuote` |
| `repairQuoteCents` / `dealerRepairQuoteCents` / `repairNetNavCents` / `machineRepairQuote` | engine/machinery.ts | yes | repair handler |
| `resaleValueAtCondition` / `realisticResaleValueCents` / `USED_MACHINE_SALE_HAIRCUT_PCT` | engine/machinery.ts | yes | NAV, sell, auction, repair |
| `auctionRealisedGrossCents` / `auctionSettlement` / `AUCTION_COMMISSION_RATE` / `AUCTION_TRANSPORT_CENTS` / `AUCTION_MARKET_NOISE_PCT` / `AUCTION_RELIST_COST_CENTS` | engine/machinery.ts | yes | auction handlers |
| `checkMachineConfigure` / `machineCapabilityVerdict` | engine/machinery.ts, engine/scheduler/machine-capability.ts | yes | configure tool, activation, scheduler |
| `dieselQuoteCentsPerL` / `fuelDeliveryCostCents` / `fuelBulkDiscountRate` / `FUEL_BULK_DISCOUNT_TIERS` | engine/machinery.ts, engine/fuel-pricing.ts | yes | refuel, inputs |
| `sprayDriftDecision` / `DRIFT_RISK_TOLERANCE` | engine/application-constraints.ts | yes | community/application paths |
| `checkApplicationLabel` / `CROP_PROTECTION_LABELS` / `DRIFT_MIN_WIND_MPH` | engine/application-constraints.ts | yes | spray work-order label checks |
| `createMachinerySystem` | engine/machinery-system.ts | yes | `createStandardSystems` |
| `refuel` / `calibrate_equipment` / `lay_up_machine` entries | tools/registry/machinery-logistics.ts | yes (consts) | `machineryLogisticsToolEntries` |
| `machineryToolEntries` / `repairToolEntries` / `auctionToolEntries` | tools/registry/*.ts | yes | `TOOL_REGISTRY` |
| `applySprayWorkOrder` / `applySprayWorkOrderCore` | engine/crop-operations.ts | yes | `applyCropWorkOrderCompletion`, contractor spray |
| `sprayEfficacyForField` | engine/agronomy-spray-efficacy.ts | yes | agronomy |
| `buildObservation` / `runTick` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` | engine/observe.ts, tick.ts, ledger.ts, scoring.ts, state/invariants.ts | yes | core loop |
| `fallbackArgKeysFor` (`recommendationId`, snake_case) | tools/input-schema-fallbacks.ts | yes | provider schemas |

## Verified constants / arithmetic

- Sprayer catalog: new 14,000,000¢, used 7,350,000¢, lease 315,000¢/mo, lead 35 days, 12 L/h, 400 L tank, T3, capabilities `spray` + `transport_machine`.
- Used mint: condition 58, engine hours 2000, `lastServiceEngineHours` 2000.
- `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)`; cold wearFactor 4, warm 0.5; mud ×2.5 (water ≥0.85), frozen ×1.6 (<2 °C), forced ×1.5.
- `breakdownHazard = min(0.25, 0.01 + 0.15 × ((100 − condition)/100) × min(1, hours/10))`; `machineBreakdownProbability` clamps to 0.6.
- `CALIBRATION_INTERVAL_DAYS.sprayer = 180`; over-apply 15%, overlap 7.5%.
- Fuel: 15¢/L delivery, bulk 2% ≥500 L, 5% ≥1,000 L, elevator pump +20¢/L, reserve 5 L, yard tank 2,000 L.
- Repair: downtime base 2/4 + parts delay 0/5/2 − express 1 − yard 1, floor 1; express ×1.5; yard ½ price + `spare-parts` lot + skill ≥0.5 + 4 crew hours.
- Auction: 3% commission, 15,000¢ transport, ±10% noise, 7,500¢ failed-sale fee once; `realisticResaleValueCents` = `appraisalResaleCents` (wear hours/5000 cap 0.6, aging 5%/yr cap 0.4, 25% haircut).
- Cold: `coldStartFailureRisk` 0.25 for summer diesel in a freeze; `machineColdExposureLossPct` max 8%; annual cap 6 exposure nights.

## Source-derived arithmetic checks (not runtime claims)

- Used sprayer opening NAV: full-condition basis 14,000,000 × 0.58 = 8,120,000; wear 2000/5000 = 0.40; age `machineAgeYears(2000) = 2` → aging 0.10; after wear 8,120,000 × 0.50 = 4,060,000; × 0.75 haircut = **3,045,000¢** vs 7,350,000¢ paid — the SP-01 gap.
- New sprayer (condition 100, 0 h, age 0): NAV = 14,000,000.

## Limits of this verification

- No `runtime-probed` claims. Behaviour of the dispatcher, scheduler tick, ledger reconciliation and scoring over a full year is inferred from source only.
- No prior `agent-readiness*/`, `code-quality*/`, sales or environmental audit was consulted for status; only the prompt's own prior notes were used as context and re-derived.
- `applyCalibrationConsequences`, `applyMachineLayUp`, `runScheduledMaintenance` and `applyMachineOdometer` are module-internal (not exported) but each has a live caller inside `machinery-system.ts`; this is not a defect.

