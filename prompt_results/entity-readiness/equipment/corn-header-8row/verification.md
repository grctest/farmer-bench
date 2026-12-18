# Verification — `corn_header_8row` entity readiness audit

## Evidence classes used

- **source-verified** — read directly from current files/symbols in `/workspace/farmer-bench/src/farmbench` and current `lat.md/` design docs. This is the only class used for material claims below.
- **committed-artifact** — checked-in reference/golden/API-manifest files. Read where noted, never treated as proof of current runtime behavior.
- **runtime-probed** — none. No dispatcher invocation, no fixed-seed run, no `bun test`, no full check chain, no live model/provider was executed. Per operator instruction the optional fixed-seed dispatcher probe was skipped; **runtime behavior was not re-probed**.
- **historical** — the prior report in this folder, used only to preserve finding IDs and suggest probes; no current status was inferred from it.

## Probe and constraint record

| Item | Value |
|---|---|
| Seed | `ch8-audit-seed-2026` (recorded, not executed) |
| Ruleset | `standard` |
| Opening scenario | Shipped opening fleet; `corn_header_8row` condition 60, catalog resale anchor 700,000c, persisted resale 525,000c after `withRecomputedResale` |
| Horizon | 365 days / 1,460 ticks / 4 phases per day |
| Tests run | None (operator forbade them) |
| Dispatcher probe | Skipped (operator forbade runtime probing); runtime behavior not re-probed |
| Models / providers | None invoked |
| Source modified | None — report markdown only |

## Design docs read (current, non-test)

`README.md`, `CHANGELOG.md`, and the non-test Markdown files directly under `lat.md/` focused on: `machinery-labor.md`, `catalog.md`, `catalog-loaders.md`, `catalog-domains.md`, `crop-operations.md`, `scheduler.md`, `weather.md`, `finance.md`, `marketing-channels.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `events-markets.md`, plus cross-referenced `catalog-loaders.md`, `crop-operations.md#Hauling and storage`, `invariants.md`, `scoring.md`, `state-model.md`, `architecture.md`, `simulation.md`, `design-decisions.md`, `error-model.md`. `plans/` and `deferred/` were not used to establish status.

## Source files and symbols inspected (all source-verified)

| Area | File / symbol | What it established |
|---|---|---|
| Catalog identity | `catalog/data/equipment.json` `corn_header_8row` / `grain_header_20ft`; `catalog/equipment.ts#parseEquipmentCatalog`, `#validateMachine` | One unambiguous 6.1 m combine-mounted `kind: header`, crop scope `corn/corn_early/sorghum/sunflower`, `working_speed_kph: 8`, distinct `purchase_price_cents 2,200,000` / `used_price_cents 1,155,000` / `lease_cents_per_month 49,500`, `lead_time_days 7`; duplicate-id and header-mount/crop-scope validation |
| Opening fleet | `catalog/data/equipment.json` starting fleet `corn_header_8row` condition 60 / 700,000c; `engine/scenario.ts#withRecomputedResale` 587–639 | Condition 60 persisted; catalog anchor divided out and recomputed to the same-day cash quote; invariant guards drift |
| Acquisition | `tools/registry/machinery.ts#machineryToolEntries` `buy_machine` 826–1311, `lease_machine` 1678–, `sell_machine` 1460–1604 | Catalog-derived pricing, used/new/lease labels distinct, caller `machineId` ignored, unique `nextMachineId`, 7-day lead stamps `availableYearIndex/availableDay`, cash+equipment ledger once, replay idempotency marker |
| Configure/compat | `engine/machinery.ts#checkMachineConfigure` 849–981, `#headerCoversCrop` 984–989, `#HEADER_SWITCH_HOURS` 780, `#isHeaderMachine` 341, `#headerBreakageHazard` 351; `tools/registry/machinery-configure.ts#resolveFleetBinding` 46–141, `#configureMachineToolEntry` | Combine-mount hard rule, literal crop-scope includes (`corn_early` never widens to soybean), 1 h switch charged to order `switchHoursPending` and scheduler debit, header-only breakage curve |
| Activation | `tools/registry-work-order-activation.ts#resolveMachineBinding` 1231–1489, caller 269; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | CH8-FLEET-RECORD gap: `headerId` catalog-only at activation; attachment path requires fleet record; `headerCoversCrop` rechecked; combine/gating |
| Capacity | `tools/registry-work-orders.ts#capacityForOrder` 650–717; `engine/crop-operations.ts#machinePhysicsForOrder` | 6.1 m width and 8 kph from the header catalog row reach `implementWidthM`/`speedKmh` capacity math, with `COMBINE_SETTING_WINDOWS.maxGroundSpeedKph` fallback |
| Loss/quality | `engine/harvest.ts#combineLossFromSettings` 354–412, `#headerMismatchOutcome` 453–467, `#HEADER_MISMATCH_LOSS_PCT` 436, `#harvestToInventory` 808–939, `#headerMismatchAtOrder` 482–497; `engine/machinery.ts#combineRotorLossPct` 1724–1750; `engine/crop-completion-harvest.ts` 1000–1079, 1400–1456; `engine/machinery-system.ts#applyCombineLoss` 1498–1598 | 18% soybean mismatch + 5% dockage applied once to int bushels, `mismatchOverride` acknowledgement path, single-writer `combineLossApplied`, dual loss-authority drift, weather-derived lodging |
| Storage | `engine/storage-logistics.ts#storageCapacityAvailable` 762, `#advanceWetHoldingClocks` 796; `engine/drying.ts#binEntryAllowed` 1863, `#grainHandlingCropIdFor` 424; `tools/registry/storage.ts#storageIntakeRuleReadout`; `engine/crop-completion-harvest.ts` 680–719 | `BIN_FULL`/`UNSAFE_STORAGE` gates, wet clocks start at Night, corn_early→corn profile, human bin-entry gate kept separate from intake |
| Wear/breakdown | `engine/machinery.ts#applyMachineWear` 265–295, `#breakdownHazard` 301–311, `#machineGrounded` 722, `#machineWorkRateFactor` 375; `engine/machinery-system.ts` 400–529; `engine/observe-alerts.ts` 1696–1711 | Condition decay from hours, header breakage curve, grounding and zero work-rate, pre-failure condition alert, unconditional night pass |
| Repair | `tools/registry/machinery-repair.ts#repairToolEntries` 53–482; `engine/machinery.ts#repairMachine` 466–475, `#repairDowntimeDays` 1011–1039, `#machineRepairQuote` 1129, `#readyTickAfterDays` 1195 | Reachable repair handler, parts+labour debited once via `postOnceKeyedLedgerEntry`, second claim `REPAIR_ALREADY_PENDING`, resume list rewritten |
| Winter/storm | `tools/registry/machinery-logistics.ts#layUpToolEntry` 1517–1703; `engine/machinery.ts#machineColdExposureLossPct` 1615–1632, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` 1609; `engine/machinery-system.ts#applyMachineColdExposure` 2572–2674; `engine/infrastructure-assets.ts#applyMachineStormDamage` 1477–1534, `#protectAssetsFromFlood` 1670–1735; `engine/events.ts` 1180–1201 | Covered lay-up, capped cold exposure, storm damage notice, flood protection reachable through `registry/infrastructure.ts` |
| Resale/NAV | `engine/machinery.ts#resaleValueAtCondition` 506–518, `#realisticResaleValueCents` 580–595, `#auctionRealisedGrossCents` 1954–2010, `#auctionSettlement`, `#machineSaleQuoteCents` 1905–1910; `tools/registry/machinery-auction.ts` 195–279; `engine/scoring.ts#collectRawSums` 765–783, `#scoreFarmRun` 1291 | Condition-based quote, engine-derived auction gross/fees/reserve, single posting, CH8-USED-NAV arithmetic |
| Plumbing | `tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState` 1054–1088, `#providerVisibleTools` 968, `#exportToolSchemas` 1157; `runner/dispatcher.ts` 1345–1382, 1620; `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` 1365–1375 | Phase/state availability, arg normalization and validation, post-invoke invariants, COMMON-06 resolution |
| Tick | `engine/tick.ts#runTick` 83–120, `#CANONICAL_SYSTEM_ORDER` 26–43 | Deterministic 16-system order; summary invariants every tick, full invariant hub on validate |

## Findings verification status

| ID | Class | Status |
|---|---|---|
| CH8-FLEET-RECORD | source-verified (activation path re-verified) | Open — High |
| CH8-USED-NAV | source-verified arithmetic | Open — Medium |
| CH8-SETTINGS | source-verified | Open — Medium |
| CH8-LOSS-INPUT | source-verified | Open — Medium |
| CH8-FUEL-LOAD | source-verified | Open — Low |
| CH8-INVARIANT-GROUNDED | source-verified | Open — Low |

## Limits

- Static file/symbol evidence cannot prove that a dispatcher path succeeds, that a fixed-seed 365-day run reaches terminal state, or that the header is profitable. Stage 12 is therefore **Not verifiable** and economic viability is reported separately as **Not established**.
- Arithmetic above (e.g. the 478,500c used NAV, the 525,000c opening quote, the 0.9% 8 kph loss) is source-derived and exact for the cited constants, but no runtime state snapshot was produced.
- The prior report's remaining caveats (GH-09 High; GH-01/GH-03 Medium) were re-derived from current source rather than accepted; GH-09 survives at activation, GH-01/GH-03 survive as documented. The other listed resolutions were confirmed current and are not re-reported.
