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

## Runtime probes run on 2026-01-02

After the fixes, targeted unit tests were run (not a full-year dispatcher probe):

- `bun test tests/unit/entity-readiness/equipment-self-propelled-sprayer.test.ts` — 26 pass, 1 pre-existing unrelated fail (`FB-SP-03`: `glyphosate` is absent from the current product catalog so `hire_contractor` returns `UNKNOWN_ID`).
  - SP-01: used sprayer `resaleValueCents` = `usedEquipmentNavMark(...).immediateResaleValueCents` = 5,512,500¢ (75% of the 7,350,000¢ paid); new sprayer with `guidance_rtk_kit` keeps `fullConditionValueCents` = 14,120,000¢ and resale = 10,590,000¢.
  - SP-04: `travelSpeedKphFor('sprayer_self_propelled', catalog.equipment)` = 24 kph; `checkMachineConfigure` attach switch = 12 km (was 4 km via the 8 kph fallback); `sprayer_pull_60ft` still falls back to 8 kph.
  - RTK-OVERLAP: `sprayerOverlapWastePct` = 0.075 (no kit), 0 (fresh RTK), 0.0375 (lapsed stamp); completion debit 8,000¢ (fresh RTK) < 8,300¢ (lapsed) < 8,600¢ (no kit).
  - SP-10: overdue spray consumes 92 L once (1,000 → 908 L), one 9,200¢ `crop_protection` debit, Night adds only the overlap share.
  - Legacy auction constants: source scan clean; `appraisalResaleCents(10M, 0 h, 0 yr, 25%)` = 7.5M, `appraisalAgePct(10)` = 0.4, 10-year machine = 4.5M.
  - `transport_machine`: `start_work_order` creates the order; the sprayer activates it; `skid_loader` is refused `NO_CAPABLE_EQUIPMENT`.
- `bun test tests/unit/entity-readiness/equipment-pull-type-sprayer-60ft.test.ts` — 29 pass, 1 pre-existing unrelated fail (`PTS-60-08` calibration idempotency); PTS-60-05 (RTK overlap) still passes.
- `bun test tests/unit/engine/household-upkeep-calibration.test.ts` — 5 pass, 0 fail.
- `bun test tests/unit/entity-readiness/equipment-grain-header-20ft.test.ts tests/unit/entity-readiness/equipment-mulcher.test.ts` — 58 pass, 2 pre-existing unrelated fails (`MUL-009` cover termination).

## Source-derived arithmetic checks (post-fix)

- Used sprayer opening NAV: full-condition basis from `usedMarketFullConditionBasisCents(7,350,000, 58, 2000, 0)` = 21,120,690; × 0.58 = 12,250,000; wear 2000/5000 = 0.40 → 7,350,000; × 0.75 haircut = **5,512,500¢** = 75% of the 7,350,000¢ paid — agrees with `usedEquipmentNavMark`.
- New sprayer (condition 100, 0 h, age 0): full-condition basis 14,000,000; NAV = 14,000,000 × 0.75 = 10,500,000¢.

## Limits of this verification

- No full-year fixed-seed dispatcher probe or full check chain was run; the unit tests above exercise the specific findings, not a full 365-day economic run.
- No prior `agent-readiness*/`, `code-quality*/`, sales or environmental audit was consulted for status; only the prompt's own prior notes were used as context and re-derived.
- `applyCalibrationConsequences`, `applyMachineLayUp`, `runScheduledMaintenance` and `applyMachineOdometer` are module-internal (not exported) but each has a live caller inside `machinery-system.ts`; this is not a defect.

