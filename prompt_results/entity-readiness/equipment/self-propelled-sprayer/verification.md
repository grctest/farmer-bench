# Verification — The self-propelled sprayer (`sprayer_self_propelled`)

## Audit frame

| Parameter | Value recorded for this audit |
|---|---|
| Fixed seed | `'7'` (the seed used by the shipped entity-readiness test source; no live draw was executed here) |
| Ruleset | `standard` |
| Opening scenario | `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Horizon | 365 crop days / 1,460 ticks / 4 phases per day (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`, `#PHASES_PER_DAY`) |
| Runtime probe | **Not performed.** The operator forbade tests, test harnesses, CI checks and live model/API calls. Static file/symbol evidence only; no dispatcher path was re-probed. |
| Prior reports | Historical leads only (`prompt_results/entity-readiness/equipment/self-propelled-sprayer/*`, `prompt_results/agent-readiness-v6/*`, `prompt_results/consequences/equipment/03-sprayers-and-application/*`). None used to establish current status. |

## Evidence classes used

- **source-verified** — derived by direct reads of current `src/`/`data/` files and current `lat.md/` docs; arithmetic is reproducible from cited symbols.
- **committed-artifact** — dated generated files (docs/reference, tool manifests, tests). Cited only as design intent, never as proof of runtime success.
- **runtime-probed** — none in this audit.
- **historical** — prior report claims, recorded only to track resolution status.

## Design docs read (non-test Markdown directly under `lat.md/`, plus root README/CHANGELOG)

`README.md`, `CHANGELOG.md`, and every non-test `lat.md/*.md` file were enumerated; the following were read in full for this entity: `machinery-labor.md`, `catalog-domains.md`, `catalog.md`, `catalog-loaders.md`, `simulation.md`, `scheduler.md`, `crop-operations.md`, `compliance-trade.md`, `weather.md`, `land-water.md`, `finance.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `core-primitives.md`, `state-model.md`, `invariants.md`. `lat.md/tool-catalog.md`, `tool-plumbing.md` and `tools.md` were treated as the implementation map; `plans/` and `deferred/` were not used for status. `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## Source files inspected (exact symbols)

- **Catalog:** `catalog/data/equipment.json` (sprayer row); `catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`, `#validateMachine`, `#MachineSchema`.
- **Acquisition:** `engine/equipment-acquisition.ts#machineTierAllowedFor`, `#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`; `tools/registry/machinery.ts#buy_machine`, `#get_machinery_status`, `#schedule_maintenance`, `#lease_machine`; `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`; `tools/registry-types.ts#TOOL_ARG_ALIASES`.
- **Wear/grounding/fuel:** `engine/machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#MUD_WEAR_WATER_FRACTION`, `#COLD_WEAR_MULTIPLIER`, `#breakdownHazard`, `#machineBreakdownProbability`, `#machineGrounded`, `#GROUNDED_CONDITION`, `#machineFuelBurnL`, `#machineHoursUntilService`, `#machineMaintenanceCostCents`, `#machineServiceOverdue`, `#dieselQuoteCentsPerL`, `#deliveredFuelPriceCentsPerL`, `#FUEL_TANK_RESERVE_L`, `#YARD_TANK_CAPACITY_L`, `#refuelTank`, `#machineDelivered`, `#machineAvailableOrdinal`, `#travelSpeedKphFor`, `#SWITCH_TRAVEL_KMH`, `#FALLBACK_TRAVEL_SPEED_KMH`, `#repairDowntimeDays`, `#repairPartsDelayDays`, `#repairQuoteCents`, `#repairNetNavCents`, `#resaleValueAtCondition`, `#realisticResaleValueCents`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#coldStartFailureRisk`, `#COLD_START_UPSET_PCT`, `#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#withRecomputedResale`, `#checkMachineConfigure`; `engine/fuel-pricing.ts#fuelBulkDiscountRate`, `#fuelDeliveryCostCents`, `#FUEL_BULK_DISCOUNT_TIERS`, `#DIESEL_PRICE_CENTS_PER_L`; `engine/transaction-friction.ts#appraisalResaleCents`.
- **Calibration:** `engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#sprayerOverapplyPct`, `#overlapWastePct`, `#UNCALIBRATED_SPRAY_OVERAPPLY_PCT`, `#LAPSED_OVERLAP_WASTE_PCT`; `engine/machinery-system.ts#applyCalibrationConsequences`; `engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`; `tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#refuelToolEntry`, `#lay_up_machine`.
- **Night systems:** `engine/machinery-system.ts#createMachinerySystem`, `#applyMachineOdometer`, `#runScheduledMaintenance`, `#applyMachineLayUp`, `#applyMachineColdExposure`, `#MACHINE_LAY_UP_COST_CENTS`, `#completeReadyRepairs`; `engine/systems.ts#createStandardSystems`; `engine/tick.ts#runTick`.
- **Binding/scheduling:** `engine/scheduler/index.ts#operatorQualifiedForOperation`, `#SPRAY_REQUIRED_CERTIFICATION`, `#WPS_REQUIRED_CERTIFICATION`, `#SPECIALTY_FOR_OPERATION`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `tools/registry-work-orders.ts#createSprayWorkOrder`; `tools/work-order-label-checks.ts#applicatorCertified`, `#checkStandardSprayBlocks`, `#checkZoneSprayBlocks`.
- **Application constraints:** `engine/application-constraints.ts#checkApplicationLabel`, `#pollinatorAllowed`, `#driftOffTarget`, `#complaintLikely`, `#sprayDriftDecision`, `#DRIFT_RISK_TOLERANCE`; `engine/community.ts#sprayDriftDecision`, `#SPRAY_DRIFT_RISK_TOLERANCE`.
- **Crop effect:** `engine/crop-operations.ts#applySprayWorkOrderCore`.
- **Repair/auction/lien:** `tools/registry/machinery-repair.ts#repairToolEntries`; `tools/registry/machinery-auction.ts#auctionToolEntries`; `engine/lender.ts#lienSaleGuard`; `engine/workforce.ts#attemptCertification`, `#CERT_EXAM_IDS`.
- **Settlement/observation/scoring:** `engine/ledger.ts#postLedgerEntry`, `#hasLedgerOnceKey`; `engine/observe.ts#buildObservation`; `engine/observe-alerts.ts#noticeEnablingTool` (SPRAYER_UNCALIBRATED mapping); `engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#FORCED_LIQUIDATION_HAIRCUTS`, `#forcedLiquidationNav`; `engine/state/invariants.ts#assertStateInvariants`; `runner/dispatcher.ts#invokeToolCore`, `#assertStateInvariants` call at #1620; `tools/tool-codes.ts#TOOL_RESULT_CODES`.

## Probes and limits

- No `bun test`, full check chain, CI check, seed dispatcher run, or live model/API call was executed, per the operator's hard constraint.
- Stage 12 profitability and second-season repeatability are therefore reported as **Not verifiable**, not as passing or failing at runtime.
- Source-derived impossibility/defect claims are explicitly arithmetic or caller-graph facts (e.g. SP-01's NAV computation, SP-HIGH-01's three owner-exempt branches, SP-05's binary RTK flag, SP-10's two posting paths). None claims a dispatcher call succeeded.
- Committed artifacts (tests under `tests/unit/entity-readiness/equipment-self-propelled-sprayer.test.ts`, `docs/reference/*`) were read only to understand intended seams; their dated results are not used as current-state proof.

## Verdict link

Overall **Partially functional**; technical support partial (High 1 / Medium 2 / Low 2), economic viability not established. See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
