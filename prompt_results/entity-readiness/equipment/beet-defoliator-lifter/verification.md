# Verification — `beet_defoliator_lifter`

## What was verified

Every material claim in this pack carries one evidence class: **source-verified** (read from current `src/`), **committed-artifact** (a checked-in catalog/row/artifact), **runtime-probed** (an executed dispatcher run), or **historical** (an earlier audit or changelog statement). This is a source-only audit: no `bun test`, no full check chain, no `tsc`/lint, no live model provider. **No fixed-seed dispatcher probe was performed and no runtime behavior was re-probed.** Economic conclusions are closed-form arithmetic over published catalog/engine constants, not a profitable seed.

## Persona and frame recorded for all evidence

Seed `beet-lifter-audit-7` (fixed, not seed 1); ruleset `realism_v1`; opening `standard`; horizon 365 days / 4 phases / 1,460 ticks. No seed-1 or scripted-reference profitability is assumed.

## Source and corpus inspected

Shared corpus (design docs) read for intent: all non-test Markdown directly under `lat.md/` — in particular `machinery-labor.md`, `scheduler.md`, `crops.md`, `crop-operations.md`, `marketing-channels.md`, `weather.md`, `finance.md`, `events-markets.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `scoring.md`, `invariants.md`, `compliance-trade.md`, `environmental-systems.md`, `runner-internals.md`, `error-model.md` — plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/` and `deferred/` were not consulted for current status. `lat.md/crop-operations.md` line 74 documents the 0.8x sugar-beet fallback and line 217 marks `cropQualitySaleOverlay` advisory-only.

Pack-specific current source inspected (all `src/farmbench/…`):

- `catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#parseEquipmentCatalog`, `#validateMachine`, `#assertNoOrphanImplements`, `#assertOperationCoverage`; `catalog/data/equipment.json` (lines 890–916), `catalog/data/crops/sugar_beet.json`, `catalog/data/grain-handling.json` (sugar_beet profile), `catalog/crops.ts#cropCalendarWindow`.
- `tools/registry.ts#TOOL_REGISTRY/#machineryToolEntries/#providerVisibleTools/#exportToolSchemas/#availableToolsForState`; `tools/registry/machinery.ts` (status 634–827, buy 828–1313, cancel order 1314–1456, sell 1457–1606, schedule maintenance 1609–1676, configure 1677, lease 1678–1943, contractor/auction/repair barrels 1607–1608, lift-window refusal 182–217, `deliveredCalibrationDays` 324–339); `tools/registry/machinery-configure.ts`, `tools/registry/machinery-repair.ts`, `tools/registry/machinery-logistics.ts` (calibrate 112, lay-up 1520–1745, unlay 1751+), `tools/registry/machinery-auction.ts`, `tools/registry-work-order-activation.ts` (1320–1501), `tools/registry-work-orders.ts` (615–714, 1351), `tools/registry/storage.ts` (root/clamp paths), `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS/#fallbackArgKeysFor`, `tools/registry-types.ts#normalizeToolArgKeys`.
- `engine/equipment-acquisition.ts` (full), `engine/machinery.ts` (identity/wear/condition/configure/repair/fuel/cold/exposure/auction/resale sections), `engine/machinery-system.ts#createMachinerySystem`, `#regimeFuelUplift`, `#isCatalogCombine`, `#applyCalibrationConsequences`, `#applyMachineOdometer`, `#applyMachineLayUp`, `#applyMachineColdExposure`, `#runScheduledMaintenance`, `#completeReadyRepairs`, `#deliverDueFuel`.
- `engine/scheduler/index.ts` (productive-hours/work-rate coupling ~1100), `engine/scheduler/machine-capability.ts#harvestImplementCoversCrop`, `engine/scheduler/capacity.ts`, `engine/scheduler/work-orders.ts`.
- `engine/crop-completion-harvest.ts#applyHarvestCompletion` (BIN_FULL 680–737, quality 999–1026, scope-reject 1275–1287), `engine/crop-completion.ts#applyCropWorkOrderCompletion`, `engine/crop-operations.ts#applyFieldOperationCompletion`, `engine/crop-quality.ts#SUGAR_BEET_QUALITY_BANDS/#sugarBeetQuality/#rootHoldingDays/#rootFrostExposureLossPct/#applyRootFrostExposure/#advanceStoredCropQuality`, `engine/storage-logistics.ts#storageCapacityAvailable/#storedQuantityInStructure/#rootOccupancyCwt`.
- `engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS/#CONTRACT_SALE_STRICT_CROPS/#contractSaleMode/#contractSettlementMode/#CONTRACT_FALLBACK_FACTOR`, `engine/calibration.ts` (full), `engine/observe.ts#buildObservation` (clamp/contract alerts 450–539), `engine/transaction-friction.ts#appraisalResaleCents`, `engine/scoring.ts#collectRawSums`, `engine/ledger.ts#postLedgerEntry`, `engine/tick.ts#runTick`, `engine/state/invariants.ts#assertStateInvariants`, `runner/dispatcher.ts` (invariant call at 1620).

## Callers of named helpers (live-call check)

| Helper | Live callers found |
|---|---|
| `parseEquipmentCatalog` | `loadEquipmentCatalog` → registry/catalog load (source-verified) |
| `machineryToolEntries` | single spread into `TOOL_REGISTRY` (`tools/registry.ts:189`); no duplicate/shadow |
| `buyMachine` / `leaseMachineCostCents` | `buy_machine` handler (1268), `lease_machine` handler (1742, 1869, 1923) |
| `checkMachineConfigure` / `headerCoversCrop` | activation gate (`registry-work-order-activation.ts`), `machinery-configure.ts`, `hire-contractor.ts`, `scheduler/machine-capability.ts` |
| `applyMachineWear`, `weatherWearMultiplier`, `breakdownHazard`, `machineBreakdownProbability`, `machineFuelBurnL`, `machineHoursUntilService`, `machineGrounded`, `machineWorkRateFactor` | `machinery-system.ts#createMachinerySystem`, `scheduler/index.ts` |
| `repairQuoteCents`, `repairDowntimeDays`, `machineRepairQuote` | `machinery-repair.ts#repair_machine`, Night breakdown branch |
| `resaleValueAtCondition`, `auctionRealisedGrossCents`, `realisticResaleValueCents` | sell/auction handlers, `withRecomputedResale`, scoring |
| `coldStartFailureRisk`, `machineColdExposureLossPct`, `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER` | `machinery-system.ts`, `observe` cold notices, `registry/inputs.ts`, `registry/livestock/registry-livestock.ts` |
| `applyMachineLayUp`, `applyMachineColdExposure`, `runScheduledMaintenance`, `applyCalibrationConsequences`, `applyMachineOdometer` | all invoked from `createMachinerySystem` run loop |
| `sugarBeetQuality`, `sugarBeetStorability`, `rootHoldingDays`, `applyRootFrostExposure` | `crop-completion-harvest.ts`, `observability.ts`, `agronomy.ts` |
| `storageCapacityAvailable` | `crop-completion-harvest.ts`, `tools/registry/storage.ts`, `machinery-logistics.ts`, `forage.ts` |
| `postLedgerEntry`, `assertStateInvariants`, `runTick`, `scoreFarmRun`/`collectRawSums` | ledger postings, dispatcher post-invoke, tick loop, scoring |

## Probes

None. The optional fixed-seed public-dispatcher probe was skipped (no explicit operator authorization in this audit task); runtime success is claimed nowhere.

## Limits

Source inspection proves registration, wiring, arithmetic and guard ordering; it cannot prove that a seeded dispatcher path reaches a terminal state without harness faults. No test command was run. Commit-dated artifacts and the prior report are historical leads only. Stage 13 (profit/invariants/repeatability) is therefore reported **Not verifiable** even though its invariants and guard wiring are source-wired.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, engine mutations, constants, gates, caller graph, closed-form NAV arithmetic |
| committed-artifact | `equipment.json`, `sugar_beet.json`, `grain-handling.json` catalog rows |
| runtime-probed | nothing |
| historical | prior pack IDs (`BT9-*`, `COMMON-*`, `F-EQ-02`) and prompt remediation notes |
