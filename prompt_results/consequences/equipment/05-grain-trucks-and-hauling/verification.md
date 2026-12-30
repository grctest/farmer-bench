# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree.

**No runtime probe was run and none was authorised.** The prompt's §1.5 states runtime is not re-probed unless a
minimal fixed-seed public-dispatcher probe is explicitly authorised; this run was not authorised to probe, and the
prompt's §9 also forbids running tests, lint, typecheck, `lat check`, full checks or live providers. Every claim in
this report is therefore **source-verified** (static read of the current source), not **runtime-probed**.

## Run identity used for the source-derived assertions

| Field | Value |
|---|---|
| seed | 1 (default); 2 and 3 noted for repeat |
| ruleset | standard |
| opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| observability / detail | full; livestock detail `herd` |
| perturbation | baseline |
| difficulty | standard |
| stance | pragmatist |
| horizon | 365 days (730 days for delayed receivables / carryover) |
| realism variant | `realism_v1` only where zoned harvest sources are referenced |

## Opening assets (from `src/farmbench/catalog/data/equipment.json` and `scenario.ts#buildStartingState`)

| Asset | Role | Opening values |
|---|---|---|
| `grain_truck_25t` | opening truck | `machineId` = `grain_truck_25t`, `equipmentId` = `grain_truck_25t`, condition 60, engineHours 6500, `fuelTankL` 300, `fuelGrade` summer, `winterDiesel` undefined (false), `calibrationDays` undefined, `odometerKm` undefined |
| `grain_truck_25t` catalog row | definition | `payload_tons` 25, `fuel_l_per_km` 0.35, `fuel_capacity_l` 300, `capabilities` [haul, unload_grain, transport_machine], `lead_time_days` 7, purchase 4,000,000c |
| `grain_truck_second` | purchasable | `payload_tons` 25, 0.35 L/km, 300 L, purchase 4,500,000c, lead 7 d, generated `machineId` `M-###` |

## Source-symbol anchors cited by the prompt

| Anchor | File | Symbol | Live caller (source) |
|---|---|---|---|
| `catalog/equipment.ts#EQUIPMENT_OPERATIONS` | present | `const` | yes (catalog schema/operation validation) |
| `catalog/equipment.ts#MachineSchema` | present | `const` | yes |
| `catalog/equipment.ts#parseEquipmentCatalog` | present | `function` | yes |
| `scenario.ts#buildStartingState` | present | `function` | yes |
| `crop-haul.ts#haulLoadGate` | present | `function` | yes (`haul_load`, `haulComplianceVerdict` sibling) |
| `crop-haul.ts#applyHaulWorkOrder` | present | `function` | yes (scheduler completion hook) |
| `crop-haul.ts#recordedHaulDistanceKmBasis` | present | `function` | yes |
| `crop-haul.ts#HaulLoadGateCode` | present | `type` | n/a |
| `elevator.ts#truckLoadsForBushels` | re-export from `freight.ts` | `function` | yes |
| `elevator.ts#ELEVATOR_HANDLING_CENTS_PER_BU` | present (3) | `const` | yes |
| `elevator.ts#TRUCK_PAYLOAD_SHORT_TONS` | re-export | `const` | yes |
| `elevator.ts#DEFAULT_BUSHEL_WEIGHT_LB` | re-export | `const` | yes |
| `calibrated-livestock.ts#CALIBRATED_MACHINERY` | present | `const` | yes |
| `calibrated-livestock.ts#axleLimitLb` | present | `function` | yes (`haulLoadGate`, `haulComplianceVerdict`) |
| `calibrated-livestock.ts#springFrostRestrictionsActive` | present | `function` | yes |
| `logistics.ts#logisticsToolEntries` | present | `const` | yes (`TOOL_REGISTRY`) |
| `logistics.ts#haulDistanceKm` | present | `function` | yes |
| `logistics.ts#rankHaulDestinations` | present | `function` | yes |
| `market-channels.ts#marketChannelsToolEntries` | present | `const` | yes |
| `scheduler/index.ts#createSchedulerSystem` | present | `function` | yes (tick system) |
| `scheduler/index.ts#operatorQualifiedForOperation` | present | `function` | yes |
| `scheduler/capacity.ts#capacityResourcesForState` | present | `function` | yes |
| `scheduler/capacity.ts#TRUCK_DOUBLE_BOOKING_CODE` | present | `const` | yes |
| `scheduler/capacity.ts#truckDoubleBookingRefusal` | present | `function` | yes (`machineCapabilityVerdict`) |
| `machinery-system.ts#createMachinerySystem` | present | `function` | yes (tick system) |
| `machinery-system.ts#roadHaulBurnL` | present | module-local `function` | yes (`createMachinerySystem`, `workOrderFuelBurnL`) |
| `machinery-system.ts#chargedRoadKm` | present | module-local `function` | yes |
| `machinery-system.ts#rollMachineFireIgnition` | present | module-local `function` | yes (`createMachinerySystem`) |
| `machinery-system.ts#settleMachineFireLoss` | present | module-local `function` | yes |
| `machinery-system.ts#settleMachineSpills` | present | module-local `function` | yes |
| `machinery.ts#applyMachineWear` | present | `function` | yes |
| `machinery.ts#breakdownHazard` | present | `function` | yes |
| `machinery.ts#machineGrounded` | present | `function` | yes |
| `machinery.ts#machineWorkRateFactor` | present | `function` | yes |
| `machinery.ts#machineHoursUntilService` | present | `function` | yes |
| `machinery.ts#machineServiceOverdue` | present | `function` | yes (`machineCapabilityVerdict`) |
| `machinery.ts#machineFuelBurnL` | present | `function` | yes |
| `machinery.ts#fuelBurnAgainstReserve` | present | `function` | yes |
| `machinery.ts#FUEL_TANK_RESERVE_L` | present (5) | `const` | yes |
| `machinery.ts#coldStartFailureRisk` | present | `function` | yes |
| `machinery.ts#machineColdExposureLossPct` | present | `function` | yes |
| `machinery.ts#repairMachine` | present | `function` | yes |
| `machinery.ts#repairQuoteCents` | present | `function` | yes |
| `machinery.ts#repairPartsDelayDays` | present | `function` | yes |
| `machinery.ts#repairDowntimeDays` | present | `function` | yes |
| `machinery.ts#machineSaleQuoteCents` | present | `function` | yes (`sell_machine`) |
| `machinery.ts#auctionSettlement` | present | `function` | yes |
| `calibration.ts#calibrationOverdue` | present | `function` | yes |
| `calibration.ts#tyreFuelUpliftPct` | present | `function` | yes (via `calibrationFuelUpliftPct`) |
| `calibration.ts#calibrationFuelUpliftPct` | present | `function` | yes (`regimeFuelUplift`) |
| `machinery-logistics.ts#calibrateToolEntry` | present | `const` | yes |
| `shop.ts#openRepairJob` | present | `function` | yes |
| `shop.ts#completeRepairJob` | present | `function` | yes |
| `storage-logistics.ts#consumeInventoryQuantity` | present | `function` | yes |
| `storage-logistics.ts#storedQuantityInStructure` | present | `function` | yes |
| `drying.ts#effectiveGradeForLot` | present | `function` | yes |
| `drying.ts#mycotoxinRiskIndex` | present | `function` | yes |
| `market-sale-paths.ts#settledLotPriceCents` | present | `function` | yes |
| `finance.ts#recordCustomWorkSale` | present | `function` | yes (`custom-job-market.ts`) |
| `ledger.ts#postLedgerEntry` | present | `function` | yes |
| `scoring.ts#computeNav` | present | `function` | yes |
| `scoring.ts#forcedLiquidationNav` | present | `function` | yes |
| `scoring.ts#scoreFarmRun` | present | `function` | yes |
| `machinery.ts#recordMachineSpill` | present | `function` | yes (`createMachinerySystem`) |
| `machinery.ts#cleanMachineSpill` | present | `function` | yes (`settleMachineSpills`) |
| `machinery.ts#fuelQualityUpliftPct` | present | `function` | yes (`regimeFuelUplift`) |
| `fuel-pricing.ts#fuelLotExitGate` | present | `function` | yes (refuel path) |

## Symbols named by the prompt with **no live caller** (source-checked)

| Symbol | File | Note |
|---|---|---|
| `haulSpillRecordId` / `recordHaulSpill` / `containHaulSpill` / `haulSpillContained` | `crop-haul.ts` | defined only; no caller → F-01 |
| `recordTrailerBedCleanout` / `trailerBedsFor` | `crop-haul.ts` | no public tool writes `trailerBeds`; seam always empty → F-02 |
| `TRAILER_CARRYOVER_DOCK_RATE` | `crop-haul.ts` | declared, never read |
| `machineSpillObservation` | `machinery.ts` | defined only; no caller → F-06 |
| `TRAILER_CLEANOUT_ENABLING_TOOL` (`clean_trailer_bed`) | `crop-haul.ts` | tool name not registered anywhere → F-02 |

## Replay / idempotency assertions (source-derived)

1. `applyHaulWorkOrder` returns early when `L-<order.id>-ELEV` is already in `inventory`, so the second scheduler
   completion hook for a haul order cannot mint a second lot, ticket or handling fee.
2. `settle_elevator` resolves `elevatorSettlementTicketId` and returns `ALREADY_SETTLED` for a repeated lot or ticket.
3. `postLedgerEntry` de-duplicates by `onceKey`; spill containment/cleanup, fire loss/cleanup and repair each carry a
   per-event key (`spill-contain:<machineId>:<onsetTick>`, `spill-cleanup:<machineId>:<onsetTick>`,
   `machine-fire-loss:<eventId>`, `repairLedgerOnceKey`).
4. `applyDeliveryWindowMisses` removes the booking after charging, so a missed window is penalised once.
5. `truckDoubleBookingRefusal` is re-checked in `machineCapabilityVerdict` on every activation and dispatch, so a
   second bind of a live truck fails closed with `TRUCK_ALREADY_BOUND` rather than sharing a trailer.

## Year-boundary assertions (source-derived)

1. No engine writer resets `condition`, `engineHours`, `odometerKm`, `calibrationDays`, `spill`,
   `outOfService`, or `lastServiceEngineHours` on a year change; the only resets are explicit repair/service paths.
2. `machineLaidUpForYear` is an exact-year comparison, so a prior-year lay-up expires while wear/condition persist.
3. `elevator.settlements`, `inventory` lots (`L-*-ELEV`), `extendedSystems.marketSalePaths.counterpartyStanding`
   and `scheduled` delivery items are persisted arrays, not year-scoped buckets, so a retry across the year boundary
   still reconciles.
4. `wetHoldingHours` only accumulates; no year change clears it.

## Explicit non-re-probed statement

- **Not executed:** no fixed-seed dispatcher run, no `bun test`, no `tsc`, no lint, no `lat check`, no provider
  call, no live server.
- **Consequence:** the economic verdict (profitability, NAV deltas, `P1`/`P2`/`P3` profitability, the 730-day
  receivables carry) is **not numerically verified**; only the formulas, constants and wiring are source-verified.
