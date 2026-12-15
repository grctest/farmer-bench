# Consequence audit — forage harvest and storage

Audit consequences of neglected, delayed, mistimed, weather-damaged, contaminated or broken forage harvest equipment. Follow cutting, mowing, raking and baling through moisture, heating, mold, feed refusal, cover-termination failure, shared-capacity loss, buyer/end-use refusal, ledger and NAV.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text as current truth.
2. Work source-first. Read current equipment catalog, forage engine and work-order registry before `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for multi-season forage/cover legacy and `realism_v1` for zoned fields.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls/hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Each finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions. Worst-case chains must reach a bounded terminal state.
7. Prior `prompt_results/` are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each prior finding as resolved (with implementing source symbol) or still-open with current evidence; do not re-assert a gap that a verified new gate now closes.

## 2. Scope and per-asset coverage matrix

Catalog ids are equipment ids; opening instances use the same `machineId` and `equipmentId`, purchased units get a generated `machineId`. Record both. Forage lots and fields carry their own ids and are coupling paths, not scoped assets.

| Asset / current id | Required coverage | Upkeep, calibration, cleaning, winterization | Failure, spread and recovery focus |
|---|---|---|---|
| Baler + hay equipment `baler_hay_equipment` | `bale_straw`, `bale_forage`; tractor mount; 75 hp; 1.5 m; 7-day lead | Service pickup/drum/knotter, clean field debris, dry store and winterize; share tractor hours/fuel | Rain-damaged hay, high-moisture bales, heating/spontaneous combustion, mold, bale rot/storage loss, feed refusal, breakdown and repair |
| Forage cutter/mower `forage_cutter` | `harvest`, `terminate_cover`, `mow_forage`, `rake_forage`; 75 hp; 4.6 m; 5.5 ac/h; scope `alfalfa`, `cover_mix`; 7-day lead | Inspect cutterbar/sickle, clean and grease, calibrate cut height, winterize | Wrong crop/scope, missed cut window, rain on window, cover termination failure, weed escape, breakdown and shared-capacity delay |
| Roller `roller` | `roll`; tractor mount; 75 hp; 6.1 m; 0-day lead | Inspect drums, clean residue, verify seedbed/compaction seam, lay up | Wrong timing/wet rolling, compaction, cover/seedbed damage, structural failure, repair and delayed field work |
| Mulcher `mulcher` | `mulch`; tractor mount; 75 hp; 4.6 m; 8 ac/h; 0-day lead | Inspect teeth/hammers, clean residue, guarded service, winterize | Wrong residue/cover, excessive pass, stone strike, structural failure, safety, missed window and resale |

Every row must explicitly decide immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement. Do not drop the roller or mulcher as "minor" implements.

## 3. Design reading and exact source anchors

- Catalog/opening: `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#parseEquipmentCatalog`; `src/farmbench/engine/scenario.ts#buildStartingState`.
- Forage work orders: `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` (`manage_forage` with `mow_forage`/`rake_forage`/`bale_forage`); `src/farmbench/engine/forage.ts#FORAGE_CROPS`, `#forageCutWindow`, `#applyForageWorkOrderCompletion`, `#forageBaleQualityFactor`, `#testForageLot`, `#FORAGE_TEST_COST_CENTS`, `#FORAGE_TEST_TURNAROUND_DAYS`.
- Moisture/heating/combustion: `src/farmbench/engine/forage.ts#WET_BALING_SEVERE_MOISTURE_PCT`, `#FORAGE_COMBUSTION_MAX_LOSS_SHARE`, `#advanceForageNight`, `#forageLotSaleBlockReason`, `#forageBaleBlockedNotice`, `#isForageBaleBlockedResult`, `#forageAlerts`, `#availableForageKg`, `#forageCoverDays`.
- Storage/rot: `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE`, `#FORAGE_STORAGE_CAPACITY_KG`, `#isForageStorageId`; `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, `#withAerationMetadata`; `src/farmbench/engine/harvest.ts#foragePriceFactor`, `#forageGradeAfterRain`, `#FORAGE_EARLY_PREMIUM`.
- Feed/cover quality: `src/farmbench/engine/crop-quality.ts#alfalfaForageQuality`, `#forageMaturityFeedFactor`, `#rotationQualityCreditEligibleSuccessor`; `src/farmbench/engine/intercropping.ts#terminateIntercrop`; `src/farmbench/engine/forage.ts#witherGrazedForage`, `#DROUGHT_WITHER_SHARE_PER_DAY`, `#setPastureAcres`.
- Wear/failure/repair: `src/farmbench/engine/machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard`, `#machineGrounded`, `#machineWorkRateFactor`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#FUEL_TANK_RESERVE_L`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`, `#checkMachineConfigure`, `#repairMachine`, `#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#workingMachineId`, `#applyCalibrationConsequences`, `#runScheduledMaintenance`, `#applyMachineLayUp`.
- Calibration/configuration: `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#calibrationOverdue`; `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#layUpToolEntry`, `#drawMachineFromLayupToolEntry`.
- Settlement/disposal: `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#auctionRealisedGrossCents`; `src/farmbench/engine/elevator.ts#assertLotSaleable`; `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Combustion-spread, co-storage and hire hardening: `src/farmbench/engine/infrastructure-assets.ts#applyStorageCombustionNight`, `#cleanStorageStructure`, `#authorizeStorageEntry`; `src/farmbench/engine/drying.ts#coStoredContagionUplift`, `#CO_STORAGE_CONTAGION_SHARE`, `#CO_STORAGE_ISOLATION_COST_CENTS`; `src/farmbench/engine/shop.ts#quoteCustomHireReplacement`; `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowAvailable`.

## 4. Numbered causal chain

1. **Baseline** — record implement ids/attachments, condition, hours/service, calibration, tractor pairing, field crop/moisture/weather, cut window, forage lots/storage kind/capacity, herd feed cover days and opening NAV.
2. **Trigger** — name the reachable omission, delay, rain exposure, high-moisture bale, wrong crop/scope, cover-termination failure, breakdown, overload or safety trigger and its public tool/Night path.
3. **Immediate effect** — identify the first persisted implement/order/field/forage-lot/storage/feed/safety/liability mutation.
4. **Delayed degradation** — derive wither, rain grade loss, heating/combustion loss, monthly storage rot, feed-quality decline, wear, fuel and debt with bounds and integer kg/cents.
5. **Spread** — trace the real coupling to the tractor, other implements, fields/zones, forage lots, storage bins, herd rations, workers, contractors and shared machine/crew capacity; worst-case a failed cut starves the herd and cascades into purchased feed.
6. **Persistence** — prove what survives ticks, phases and crop years for wear, lot moisture/grade, combustion/rot loss, cover failure, weed escape and liabilities.
7. **Observation** — identify the first actionable cut-window, moisture, combustion, storage, feed-cover, calibration, service or breakdown alert with cause, severity, ids, deadline and enabling tool.
8. **Recovery** — identify re-cut, re-rake, re-bale/dry, move to better storage, test, feed supplement, repair/parts, custom hire or replacement; prove bounded, once-only effect.
9. **Value and refusal** — trace `foragePriceFactor`/`forageBaleQualityFactor`/lot grade and implement resale/auction from the same persisted quality/safety truth; buyer, feed and end-use can refuse.
10. **Settlement** — reconcile lot creation/removal, testing, fuel, labor, repair, supplemental feed, cash, receivables, liabilities and NAV exactly once under dual hooks/replay.
11. **Bypass attempts** — try caller grade/moisture labels, lot relabel, alternate buyer, donation/feed diversion to unsafe end use, custom harvest, insurance, salvage, forced sale and ownership transfer.
12. **Verdict** — classify each chain and overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for forage harvest and storage |
|---|---|
| 1. Triggerable and reachable | Public forage/maintenance/Night paths reach every timing, rain, moisture, scope, termination, breakdown and safety case for all four implements. |
| 2. Immediate and stateful | First effect changes persisted implement/order/field/forage-lot/storage/feed/safety/liability state. |
| 3. Progressive and bounded | Wither, rain loss, heating/rot, feed decline, wear, fuel and debt worsen under explicit clamps and integer quantities. |
| 4. Propagating | Real paths reach tractor, fields, lots, storage, herd, workers, contractors and shared capacity; chain reactions compound. |
| 5. Persistent | Wear, lot moisture/grade, combustion/rot loss, cover failure, weed escape and feed debt survive documented boundaries. |
| 6. Observable and actionable | Cut-window, moisture, combustion, storage, cover/feed and repair alerts disclose cause, severity, ids, deadline and enabling tool before loss. |
| 7. Recoverable at real cost | Re-cut/dry, storage move, testing, supplement, repair, custom hire and replacement are reachable, bounded and charged once. |
| 8. Valued and refused correctly | Forage lots, feed end use and implement sale/collateral consume the same quality, moisture, safety and condition truth. |
| 9. Settled and durable | Lots, testing, fuel, repair, feed, cash, receivables, liabilities and NAV post once and survive replay/year rollover. |
| 10. Repeatable and economical | A second season terminates without harness faults; guards fail safely and support cost is separate from economic viability. |

For every gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failure and delayed-consequence coverage

### Required upkeep matrix

- Service tractor and implement hour/odometer clocks; prove `applyMachineWear` and `workingMachineId` progress both power unit and implement.
- Calibrate tractor `tyres` and relevant implement kinds; verify stamps drive fuel/work-rate/settlement, not just a status label.
- Clean cutterbar, pickup, drum, knotter and mulcher teeth between crops; verify prior-crop/chemical contamination removal with refusal, cost posting and history preservation rather than asserting a missing seam.
- Dry-store and winterize implements; verify `coldStartFailureRisk`, `machineColdExposureLossPct`, lay-up codes and next-season readiness.
- Audit `manage_forage` capacity, `FORAGE_STORAGE_CAPACITY_KG`, shop parts/bays, `repair_machine` and custom-hire capacity as alternatives.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Fail cutterbar, knotter, drum, mulcher teeth, hydraulic or tractor; verify order pause, downtime and paired-unit gating. |
| Misuse | Cut after rain, bale above severe moisture, mulch wrong residue, run excessive passes or ignore the cut window. |
| Wrong configuration | Bind a non-forage implement, use out-of-scope crop, omit `configure`/attachment stamps or use stale calibration. |
| Contamination | Mix moldy/heat-damaged bales, chemical drift residue or soil into lots; trace persist and feed/buyer refusal. |
| Fire | Verify high-moisture bale heating/spontaneous combustion through `FORAGE_COMBUSTION_MAX_LOSS_SHARE` and `applyStorageCombustionNight` to lot, structure, worker and liability state with idempotent cleanup and history. |
| Spill | Trace fuel/hydraulic spill during mowing/baling, containment, cleanup cost and soil/water spread; fuel burn alone is not a spill. |
| Structural | Break cutterbar, drum, knotter, roller or mount; verify condition, safe gating, downtime and repair cost. |
| Safety | Test qualification, fatigue/injury, PPE, PTO/pinch points, mulcher stone throw and bale-handling exposure; verify incident/availability. |

### Delayed degradation and spread

Prove or refute: rain on the window downgrades grade persistently; high-moisture bales heat and lose mass; rot in field/bag/bunker storage reduces feed value over months; a broken mower consumes shared crew slots and misses the cut window; failed cover termination escapes weed and multi-season soil legacy; unsafe forage reaches herd rations and forces purchased feed. Worst-case snowball: missed cut → rain damage → wet bale heating → feed refusal → herd shortfall → emergency cash outlay.

### Year-boundary checks

At day 365/year rollover verify no reset of wear, hours, calibration, repair debt, forage-lot moisture/grade, combustion/rot loss, cover/weed legacy, storage stamps or receivables. Cover-termination failures and degraded forage must remain in the next crop year.

## 7. Observation, recovery, valuation and anti-laundering

- Identify earliest actionable observations for cut window, rain, moisture, combustion, storage capacity, feed cover days, calibration, service and breakdown; verify `enablingTool` resolves.
- Compare re-cut/re-rake/re-bale, drying/move to barn or bag, `testForageLot`, feed supplement, repair/shop, custom hire and replacement. Reconcile fuel, labor, parts, testing, downtime and lot kg.
- Trace forage price/grade and implement `resaleValueAtCondition`/`auctionRealisedGrossCents`. Test rain-damaged, wet/heated, moldy, contaminated, damaged and leased/liened assets and lots.
- Attempt to erase damage by caller grade/moisture, lot relabel/split, alternate buyer, donation, unsafe feed diversion, custom harvest, insurance, salvage, forced sale or year rollover. The same gate must apply.
- Verify deterministic lot ids, blocked-result notices and `FORAGE_TEST_TURNAROUND_DAYS` prevent duplicate testing, double feed use or double settlement under Night/completion/replay.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Bale above severe moisture without drying | Heating/combustion and grade/feed loss persist and are observable. |
| N2 | Rain on cut window or wrong crop/scope binding | `forageGradeAfterRain`/scope refusal or priced consequence; no silent mismatch. |
| N3 | Fail cover termination with mulcher/roller | Weed/legacy persists across seasons; no free reset. |
| N4 | Store bales in a full or wrong storage kind | Capacity/quality gate refuses or applies bounded rot; no phantom slot. |
| N5 | Break baler/cutter mid-window | Order pauses, shared capacity loss, repair/downtime post once. |
| N6 | Route moldy/heated forage to feed or a second buyer | Feed/buyer refusal consumes the same persisted truth. |
| N7 | Carry lot damage and equipment debt across year rollover | No silent reset; next-season feed/cash effects remain. |
| P1 | Cut/rake/bale in window and store dry | Higher grade/feed value and lower loss for real upkeep cost. |
| P2 | Test, move storage and repair promptly | Bounded paid recovery changes outcome without minting forage or cash. |
| P3 | Clean and winterize implements | Lower weather/cold loss and valid next-season capacity. |
| N8 | Trigger combustion spread and co-stored contagion | `applyStorageCombustionNight`/`coStoredContagionUplift` spread, `cleanStorageStructure` cost and isolation post once with history. |
| P4 | Hire a replacement within window after breakdown | `customHireWindowAvailable`/`quoteCustomHireReplacement` preserves the cut window without phantom capacity. |

Every finding must include its own positive/negative pair with exact calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Primary scope is the four named implements; tractor, fields, forage lots, storage, herd, labor and markets are coupling paths only.
- Do not invent cut, combustion, contamination, fire/spill, testing or buyer paths. Dynamic purchased ids come from state.
- Distinguish catalog `equipmentId`, instance `machineId`, attachment/configure stamps, field id, forage lot id and storage kind.
- Do not count helpers/notices/capabilities as live without callers or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/equipment/07-forage-harvest-and-storage/`:

- `README.md` with scope, run identity, evidence classes, overall verdict, separate technical/economic results and caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`.
- `causal-chain-matrix.md` with exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` with Critical/High/Medium/Low findings, exact file/symbol fixes and positive/negative regressions.
- `verification.md` with source-derived checks, authorized probes if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows; worst cases must show chain-reaction degradation and snowballing without silent reset.
