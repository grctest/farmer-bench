# Verification — the bulk milk tank (`bulk_tank`)

## What was verified

Every material claim is labelled with one evidence class: **source-verified** (read from current `src/`), **committed-artifact** (a checked-in catalog row or reference artifact), **runtime-probed** (an executed dispatcher/run — none in this pack), or **historical** (an earlier audit or changelog statement).

This is a source-first audit. No `bun test`, no full check chain and no live model provider were run. The fixed-seed dispatcher probe was **skipped by operator instruction**; runtime behavior was not re-probed and is not claimed anywhere.

## Audit inputs

- Seed `audit-bulk-tank-2026` (fixed, chosen, not executed); ruleset `realism_v1`; opening `standard`; horizon day 1–365, four phases/day.
- Design corpus: all non-test Markdown directly under `lat.md/` (implementation map `tool-catalog.md`/`tool-plumbing.md`/`tools.md`, plus `machinery-labor`, `catalog-loaders`, `catalog-domains`, `livestock`, `livestock-systems`, `nutrient-herd-detail`, `finance`, `state-model`, `invariants`, `scheduler`, `season-workflows`, `tool-domains`, and the remaining domain docs), plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status.
- Prior report in the target folder was read as a historical lead only; its IDs survive where current source supports them.

## Pack-specific source inspected (all current)

| Area | Symbols / files |
|---|---|
| Catalog | `catalog/equipment.ts#parseEquipmentCatalog` (191), `#EQUIPMENT_OPERATIONS` (8); `catalog/data/equipment.json` `bulk_tank` row (973): specialist/T1, `construct`, 2,200,000¢ / 1,100,000¢ / 50,000¢/mo, `milk_capacity_l 2000`, `lead_time_days 14`. `catalog/data/events/events.json#cooler_failure` (113): p=0.25, 2 ticks. |
| Acquisition | `engine/equipment-acquisition.ts#buyMachine` (48), `#sellMachine` (78), `#leaseMachineCostCents` (102), `#machineTierAllowedFor` (33); `tools/registry/machinery.ts#buy_machine` (831), `#lease_machine` (1681), `#sell_machine` (1460), `configureToolEntries` alias (103). |
| Registry/plumbing | `tools/registry.ts#TOOL_REGISTRY` (844), uniqueness assert (908), `#availableToolsForState` (1054), `#providerVisibleTools` (968), `#exportToolSchemas` (1157); `runner/dispatcher.ts#invokeToolCore` (1084), `#normalizeToolArgKeys` application (1361), invariants (1620); `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` (1365). |
| Machinery physics | `engine/machinery.ts#applyMachineWear` (265), `#weatherWearMultiplier` (179), `#machineWorkRateFactor` (375), `#machineGrounded`/`GROUNDED_CONDITION` (722/651), `#machineHoursUntilService` (240), `#machineMaintenanceCostCents` (253), `#breakdownHazard` (301), `#machineBreakdownProbability` (317), `#checkMachineConfigure` (849), `#repairPartsDelayDays`/`#repairDowntimeDays`/`#repairQuoteCents` (997/1011/1042), `#withRecomputedResale` (561), `#realisticResaleValueCents` (580), `#coldStartFailureRisk` (1589), `#machineColdExposureLossPct` (1615), `#auctionRealisedGrossCents` (1954), `#auctionSettlement` (2106); `engine/transaction-friction.ts#appraisalResaleCents` (122). |
| Machinery Night | `engine/machinery-system.ts#createMachinerySystem` (258), Night pass (665–688), `#applyMachineLayUp` (2442), `#applyMachineColdExposure` (2572), `#runScheduledMaintenance` (2680), `#applyDeliveryNotices` (2233), `#applyMachineOdometer` (2361), `MACHINE_LAY_UP_COST_CENTS` (2356). |
| Dairy cooling | `engine/dairy-operations.ts#dailyMilkKg` (153), `#nextTankTempC` (207), tank constants (184–198), `#headWeightedTankTempC` (488), `#bulkTankOccupancyLitres` (550), `#bulkTankServiceable` (587), `#bulkTankCoolerCapacityCPerTick` (598), `#tankDumpShare` (635), `#dairyTankTick` (661), `#tankDumpNotice` (693), `#milkAndBlock` (779), `#milkOutletBlock` (901), `#dumpedMilkLossCents` (1356); `engine/livestock-tick.ts#advanceHerdForTick` tank block (1530–1554, 1589–1593, 608–654, 1801–1812); `engine/livestock.ts#updateLivestock` cooler-failure event read (419). |
| Calibration | `engine/calibration.ts#CALIBRATION_KINDS` (39), `#CALIBRATION_INTERVAL_DAYS` (76: thermostat 180 d); `engine/machinery-system.ts#applyCalibrationConsequences` (1215); `tools/registry/machinery-logistics.ts#calibrateToolEntry` (109), `bulk_tank: ['thermostat']` (85). |
| Tools / observation | `tools/registry/animal-care.ts#manageDairy` (1922; bind_tank 1965, get_dairy_status 2301); `tools/livestock/registry-livestock.ts#collect` (1544–1583, 1605–1737); `tools/livestock/registry-livestock-sales.ts` milk sale gate (937–1018, 1245–1296); `tools/registry/machinery-repair.ts#repairToolEntries` (yard skill gate ~179); `tools/registry/machinery-auction.ts#auctionToolEntries` (relist/failed-sale); `engine/observe.ts#buildObservation` (346–356, 597–606); `engine/observe-alerts.ts` dump alert (1854–1880). |
| Settlement | `engine/tick.ts#runTick` (83, invariants 117); `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun` (1291), machinery NAV fold (780); `engine/state/invariants.ts#assertStateInvariants`; `runner/dispatcher.ts` invariants (1620). |

## Probes

None. No fixed-seed dispatcher probe was authorized, so every dynamic path is marked **not re-probed**. Source inspection proves registration, wiring and arithmetic; it cannot prove that a seeded dispatcher path succeeds. Committed artifacts (catalog rows, event JSON) are dated evidence of the configured values, not proof that today's runtime behaves identically.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, availability predicates, handlers, engine mutations, Night passes, constants, gates, arithmetic, observation fields |
| committed-artifact | `equipment.json` `bulk_tank` row, `events.json` `cooler_failure` row |
| runtime-probed | nothing in this pack |
| historical | prior BT-USED-NAV / BT-COLD-CAP / TANK-HEADROOM-OBS IDs and prompt-note resolved items |

## Resolved since prior audit

Re-derived from current source (full detail in `findings-and-fixes.md`): BT-COLD-CAP resolved by the 6-night annual exposure cap; COMMON-06 resolved by the `recommendationId` fallback alias; COMMON-08 resolved by the provider-visible `lay_up_machine` with explicit codes and one 8,500¢ posting; invariants-on-post-invoke resolved in the dispatcher and `runTick`; F-EQ-02 resolved by the unconditional odometer pass; the thermostat seam resolved by `CALIBRATION_KINDS` + the 0.6 lapse factor + `calibrate_equipment`. BT-USED-NAV is retained but recomputed (574,200¢, not 478,500¢); TANK-HEADROOM-OBS is confirmed still open; BT-REPAIR-ACCEPTS-MILK is newly source-verified.

## Limits

- No economic proof: technical support and economic viability are reported separately; no seed establishes entity profitability.
- Stage 12 is "Not verifiable": a second-year persistence run, guard-path drive and full 365-day reconciliation require an executed run, which was forbidden.
- Scope kept to the tank and its direct dependencies (cows, milk flow, a parlor gate, power/ambient, a pickup buyer); the wider dairy, feed formulation and milk marketing were not audited.
