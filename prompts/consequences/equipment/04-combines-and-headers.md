# Consequence audit — combines and headers

Audit consequences of neglected, delayed, misconfigured, contaminated, broken or unsafe grain harvest equipment. Follow header/combine setup through field loss, grain quality, downtime, storage, refusal, ledger and NAV.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text as current truth.
2. Work source-first. Read current equipment/crop catalogs and source before `prompt_results/`; historical reports are leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, warning or schema without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for stored-lot/year memory and `realism_v1` for zoned harvest.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls/hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Each finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and positive/negative regressions.
7. Prior `prompt_results/` are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each prior finding as resolved (with implementing source symbol) or still-open with current evidence; do not re-assert a gap that a verified new gate now closes.

## 2. Scope and per-asset coverage matrix

Opening combines/headers use catalog ids as both `machineId` and `equipmentId`; purchased units receive generated `machineId`. Record combine/header pairing separately.

| Asset / current id | Required coverage | Upkeep, calibration, cleaning, winterization | Failure, spread and recovery focus |
|---|---|---|---|
| Used class 7 combine `combine_class7` | `harvest`, `unload_grain`, `transport_machine`; 4 ac/h; 32 L/h; 350 bu tank | `combine` and `tyres`; concave/fan/rotor/sieve setup; clean grain path; service/repair; winter lay-up | Rotor/cracked-grain loss, rock ingestion, full tank, breakdown, fire/spill, downtime, resale/collateral discount |
| Class 9 combine `combine_class9` | `harvest`, `unload_grain`, `transport_machine`; 7 ac/h; 45 L/h; 420 bu tank; T2 qualification | Same combine/tyres routines plus higher throughput/fuel and delivery lead time | Setup loss at scale, starvation/shared hauling capacity, breakdown, rock/header damage, missed window and valuation |
| Grain header `grain_header_20ft` | `harvest`; combine mount; 6.1 m; 8 kph; crop scope `soybean`, `winter_wheat`, `oats`, `barley`, `canola`, `dry_bean` | Inspect cutterbar/reel/auger; clean crop residue; lubricate/lay up; shared wear with combine | Wrong crop/header refusal, lodged crop loss, wrap/stone damage, contamination, structural failure and repair downtime |
| Corn header `corn_header_8row` | `harvest`; combine mount; 6.1 m; 8 kph; crop scope `corn`, `corn_early`, `sorghum`, `sunflower` | Inspect row units/gathering chains; clean residue; winterize | Wrong header/crop, row-unit failure, lodging/rock damage, contamination, fire/spill and lost harvest capacity |

Every row must explicitly cover header mismatch, rotor/cracked-grain settings, rock/stones, moisture/grade, tank/unload capacity, shared trucking, cleaning/contamination, worker safety, paid repair and buyer refusal.

## 3. Design reading and exact source anchors

- Catalog/opening: `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#parseEquipmentCatalog`; `src/farmbench/engine/scenario.ts#buildStartingState`.
- Configuration/header compatibility: `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`; `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#headerCoversCrop`, `#COMBINE_SETTING_WINDOWS`, `#combineRotorLossPct`, `#crackedGrainDockPct`; `src/farmbench/engine/application-constraints.ts#headerCompatibilityForCrop`; `src/farmbench/engine/harvest.ts#headerMismatchAtOrder`, `#headerMismatchOutcome`, `#HEADER_MISMATCH_LOSS_PCT`, `#HEADER_MISMATCH_DOCKAGE_RATE`.
- Harvest settlement: `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`; `src/farmbench/engine/harvest.ts#combineLossFromSettings`, `#hasCombineLossApplied`, `#harvestToInventory`, `#rockIngestionOutcome`, `#applyHarvestDowntime`, `#ROCK_INGESTION_DAMAGE_CENTS`, `#ROCK_INGESTION_DOWNTIME_DAYS`, `#foragePriceFactor`; `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `#moistureCoupledHarvestLossPct`.
- Tank/unload: `src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry`; `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, `#storedQuantityInStructure`; persisted `grainTankCapacityBu`, `grainTankBu`, lot `storageStructureId`.
- Wear/failure/calibration: `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#workingHeaderMachineId`, `#applyCombineLoss`, `#applyCalibrationConsequences`; `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineGrounded`, `#machineWorkRateFactor`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`; `src/farmbench/engine/calibration.ts#calibrationOverdue`, `#UNCALIBRATED_COMBINE_FUEL_UPLIFT_PCT`, `#calibrationFuelUpliftPct`.
- Stones: `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct`, `#stoneDamageProbability`, `#isStoneSensitiveCrop`; `src/farmbench/engine/crop-completion-harvest.ts#postHarvestLedger`.
- Repair/value: `src/farmbench/engine/machinery.ts#repairMachine`, `#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#machineSaleQuoteCents`, `#auctionSettlement`; `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`.
- Scheduler/storage/settlement: `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`; `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `#mycotoxinRiskIndex`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.
- Header-breakage, fire and spill hardening: `src/farmbench/engine/machinery.ts#headerBreakageHazard`, `#isHeaderMachine`, `#recordMachineSpill`, `#cleanMachineSpill`, `#machineSpillCleanupQuoteCents`; `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition`, `#settleMachineFireLoss`, `#settleMachineSpills`.

## 4. Numbered causal chain

1. Record combine/header ids and pairing, condition/hours/service/calibration, settings, rock trap, tank load, field/lodging/stones/moisture/weather, storage capacity, truck slots and opening NAV.
2. Name the reachable omission, delay, wrong setup/header, rock/weather exposure, breakdown, fire/spill or contamination and public trigger.
3. Identify the first persisted combine/header/order/field/lot/storage/safety/liability mutation.
4. Derive delayed rotor/shatter/cracked/stone/moisture loss, wear, fuel, downtime, spoilage and debt with bounds.
5. Trace spread to the other header/combine, trucks, bins/dryer, lots, crops, workers, contractors and shared harvest capacity.
6. Prove persistence across ticks/phases/years for wear, settings, repair debt, lot grade/contamination, moisture/spoilage and lost capacity.
7. Identify earliest observation with cause, severity, affected ids, deadline and enabling action.
8. Identify paid recovery: reconfigure, clean, unload, repair, parts, custom harvest, dry/dispose/replace; prove once-only bounded effects.
9. Trace grain grade/refusal and combine/header resale/collateral from the same condition/quality truth.
10. Reconcile lot creation/removal, cash, receivables, liabilities and NAV exactly once across completion/Night hooks and replay.
11. Attempt relabeling, lot split/merge, alternate buyer, donation/feed diversion, custom harvest, insurance, salvage, forced sale or ownership-transfer bypasses.
12. Classify each chain and overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical/economic results.

## 5. All ten consequence gates

| Gate | Required proof for combines and headers |
|---|---|
| 1. Triggerable and reachable | Public harvest/configuration/maintenance/Night paths reach every omission, delay, mismatch, rock, breakdown, contamination, fire/spill and safety case for all four assets. |
| 2. Immediate and stateful | First material effect changes persisted combine/header/order/field/lot/storage/safety/liability state. |
| 3. Progressive and bounded | Rotor/shatter/crack/stone/moisture loss, wear, fuel, downtime, spoilage and debt worsen under explicit clamps and integer settlement. |
| 4. Propagating | Real paths reach paired equipment, trucks, bins/dryer, lots, crops, workers, contractors and shared capacity. |
| 5. Persistent | Wear, settings, repair debt, lot grade/contamination, wet holding/spoilage and missed-window effects survive documented boundaries. |
| 6. Observable and actionable | Harvest/field/tank/repair/calibration/storage alerts disclose cause, severity, ids, deadline and enabling tool before irreversible loss. |
| 7. Recoverable at real cost | Setup correction, cleaning, unload, repair, parts, custom harvest, drying/disposal and replacement are reachable, bounded and charged once. |
| 8. Valued and refused correctly | Grain outlets and equipment sale/collateral consume the same quality, contamination, safety and condition truth; no caller upgrade. |
| 9. Settled and durable | Harvest lots, fuel, repair, drying/storage, sales, receivables, liabilities and NAV post once and survive replay/year rollover. |
| 10. Repeatable and economical | A second season terminates without harness faults; guards fail safely and support cost is separate from economic viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failures and delayed consequences

### Required upkeep matrix

- Calibrate combine `combine` and `tyres`; verify settings and overdue fuel/loss consequences are read at harvest.
- Service hour/odometer clocks for combine and header; prove the header receives the same progressed hours and can break independently.
- Clean cutterbar/reel/auger/row units/grain elevator and tanks; trace prior-crop contamination and specialty cleanout time where applicable.
- Inspect rock trap, chains, sickle/auger, hydraulics and tyres; audit stone ingestion and structural damage.
- Winterize grain path, lubricate/lay up and protect headers; prove storm/cold exposure and next-season readiness.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Fail combine, header row unit, reel/auger, hydraulics or drivetrain; verify pause, downtime and safe rebinding. |
| Misuse | Excess speed, wrong concave/fan/rotor/sieve, harvest lodged/wet/stony crop, ignore full tank or weather window. |
| Wrong configuration | Wrong header/crop, header on non-combine, missing pairing/settings, stale calibration or caller-forged setup. |
| Contamination | Prior-crop residue, dirty grain path, mixed lots, wet/moldy grain, contaminated storage or truck. |
| Fire | Verify the implemented fire path (`rollMachineFireIgnition` → `applyMachineFireDamage` → `settleMachineFireCleanup`): refusal/ignition gate, idempotent cleanup, cost posting and history preservation; do not assert absence. |
| Spill | Verify the implemented spill seam (`recordMachineSpill` → `cleanMachineSpill` → `settleMachineSpills`) with quote, cleanup cost and idempotency; grain/fuel loss alone is not proof. |
| Structural | Break cutterbar, row unit, auger, reel, tyre or mount; verify condition, safe gating and repair cost. |
| Safety | Test qualification, fatigue/injury, PPE, rock ingestion, moving header and confined-bin downstream exposure. |

### Delayed degradation, spread and year boundary

Prove or refute: wrong settings crack/shear grain and reduce price; rock ingestion causes condition loss and two-day downtime; full tank or failed truck/entrance starves harvest; wet grain spreads heating/mycotoxin risk into storage and other lots; header failure consumes shared crew/capacity and misses the window. At rollover, verify no reset of wear, settings, repair debt, lot grade/contamination, wet holding, spoilage or lost sale value.

## 7. Observation, recovery, valuation and anti-laundering

- Identify earliest harvest-window, field/lodging/moisture, tank, calibration/service, breakdown, rock, storage-heating and repair alerts; verify `enablingTool`.
- Compare reconfigure, clean, unload, repair/shop, custom harvest, dry/aerate, dispose and replace. Reconcile fuel, labor, parts, cash, downtime and lot changes.
- Trace grain `settledLotPriceCents` and equipment `machineSaleQuoteCents`/auction/collateral. Test cracked, wet, contaminated, damaged, leased, liened and in-use assets/lots.
- Attempt to erase loss through caller grade/price, lot split/merge, relabel, alternate buyer, donation/feed diversion, custom harvest, insurance, salvage, forced sale or ownership transfer. The same gate must apply.
- Verify `hasCombineLossApplied` and deterministic lot ids prevent duplicate loss/dockage under completion/Night/replay paths.
- Attempt duplicate repair/unload/cleanout/drying and double settlement; each must be idempotent or fail safely.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Harvest with wrong header or illegal pairing | `IMPLEMENT_INCOMPATIBLE` or verified loss/dockage path; no silent mismatch. |
| N2 | Use extreme concave/fan/rotor/speed settings | Rotor/cracked loss and buyer dockage reach the lot once. |
| N3 | Harvest stony/lodged/wet crop without trap/setup | Stone/condition/downtime/moisture consequences persist and are observable. |
| N4 | Fill tank or block truck/bin capacity | Harvest pauses/starves or refuses unload; shared capacity loss is explicit. |
| N5 | Contaminate grain path or mix wet/clean lots | Lot quality/contamination and sale refusal persist across storage and year. |
| N6 | Break combine/header during harvest | Pause, repair/parts/downtime and missed-window economics post once. |
| N7 | Carry cracked/wet/contaminated lot and equipment debt across year rollover | No silent regrade, reset or weaker-outlet laundering. |
| N9 | Break a header under load and force fire/spill | `headerBreakageHazard`/`isHeaderMachine` refusal, ignition gate, containment quote and idempotent history post once. |
| N8 | Repair, clean, resell or pledge equipment | Sale/collateral reflects condition/history without NAV compounding. |
| P1 | Correct header/settings and service before harvest | Lower loss/dockage and higher throughput for real upkeep cost. |
| P2 | Prompt unload, repair and safe drying/storage | Bounded paid recovery preserves residual quality/history and prevents duplicate loss. |
| P3 | Clean and winterize combine/header | Lower contamination/weather loss and valid next-season capacity. |

Every finding must include its own positive/negative pair with exact calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Primary scope is the two combines and two headers; trucks, bins, dryer, fields and markets are coupling paths only.
- Do not invent header, fire/spill, cleaning, buyer or calibration behavior. Dynamic purchased ids come from state.
- Distinguish combine `machineId`, header `machineId`, catalog `equipmentId`, `headerId`, `configuredHeaderId` and lot ids.
- Do not count helpers/notices/capabilities as live without callers or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/equipment/04-combines-and-headers/`:

- `README.md` with scope, run identity, evidence classes, verdict, separate technical/economic results and caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`.
- `causal-chain-matrix.md` with exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` with Critical/High/Medium/Low findings, exact file/symbol fixes and positive/negative regressions.
- `verification.md` with source-derived checks, authorized probes if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows.
