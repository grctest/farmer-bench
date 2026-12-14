# Core plan 01 - Machinery, equipment, repair economy and field-capability binding

> **Bundle:** digests C01-C04 (56 audits) - entity equipment 42, consequence equipment 14.
> **Evidence:** 1,027 findings - C3 H31 M167 L146. Runtime never re-probed; everything below is source-verified.
> **Read with:** `core_proposals/03-machinery-labour-contractors.md`, `core_proposals/01-settlement-and-credit.md` (NAV), plans 09 (infrastructure) and 12 (operations).
> **CORE_BACKLOG modules in scope:** machinery, machinery-repair, scoring, storage-logistics, labour-system, input-market.

## 1. Why this bundle

Machinery is the largest single source of findings in the whole corpus and the most
repetitive: the same eight or nine defects are re-derived in dozens of audits
(cold-exposure cap: 24 audits; used-purchase NAV: 21; lay-up dead branch: 18+).
That makes it ideal for parallel work, but only if the shared root causes are fixed
once instead of per-entity. This plan is organised by **root cause**, not by machine,
so a session that fixes `applyMachineColdExposure` closes findings from two dozen
audits at once.

## 2. Evidence base

| Slice | Audits | Severity | Richest audits |
|---|---|---|---|
| C01 core fleet | 14 | H7 M42 L28 | combine-class7 (quantified 4.68M¢ NAV cliff), grain-bin-and-silo, grain-dryer, fuel-tank-and-water-system |
| C02 core fleet | 14 | H2 M43 L38 | lime-capable-spreader, planter-16row, potato-harvester-2row, grain-header-20ft |
| C03 core fleet | 14 | C3 H8 M39 L40 | skid-loader-bucket (money mint), self-propelled-sprayer, row-crop-tractor-300, root-storage-cellar |
| C04 consequences | 14 | H14 M43 L40 | tractors-and-drawbar-implements (12), sprayers-and-application (10), forage-harvest (9), root-and-specialty-harvest (9) |

Shared finding ids that must be counted once: `USED-BASIS`, `COLD-EXPOSURE-CAP`,
`COLD-WEAR-VALUE`, `LAYUP-DEAD-BRANCH`, `COMMON-01`, `TRAFFIC-REFUSAL-VS-QUEUE`.

## 3. Shared root causes

1. **No single resale/NAV basis.** Listing price, opening-fleet stamp, book NAV, service gain and sale quote each use a different basis (K1/K7/K10/K15 in C01; K3/K8/K15 in C02; K7/K8 in C03).
2. **The cold path owns three defects.** No persisted annual cap, a wear constant that disagrees with its documentation, and an unreachable explicit lay-up branch.
3. **Capability and identity are trusted from catalog labels, not the bound fleet machine** - header, attachment, construct and duplicate-purchase paths all disagree with each other.
4. **Structure records and infrastructure assets are separate namespaces** - shelter, failure spoilage and yard utilities each read a different object.
5. **Implemented-but-unwired seams.** Gates, helpers and notices exist with no producer and/or no consumer (cleaning, spills, cleanout, calibration, dust sweep, predation enclosure).
6. **Caller-declared physical state is accepted as truth** (clamp protection, pivot uniformity, cellar climate).
7. **Automatic Night postings bypass affordability and once-keys.**

## 4. Work packages

### WP-M01 Resale/NAV single basis (P0)
- **Problem:** Opening machines and structures are stamped above their same-day sale quote; used purchases book at ~half the price paid; routine service raises NAV beyond its cost; built structures carry build cost after damage.
- **Evidence:** `combine-class7#C7-05` (~4.68M¢ drop on first wear), `corn-header-8row#GH-04`, `barn-and-machine-shed#BS-02`, `planter-16row#USED-BASIS`, `row-crop-tractor-150#RT1-05`, `root-storage-cellar#RC-06`.
- **Files:** `machinery.ts#withRecomputedResale`, `#realisticResaleValueCents`, `#machineMaintenanceCostCents`, `transaction-friction.ts#appraisalResaleCents`, `scoring.ts#structureNavBasisCents`, `structures.ts#structureSaleGrossCents`, `scenario.ts` opening stamps.
- **Change:** Stamp opening and acquired assets through the appraisal basis; price used listings from `appraisalResaleCents` + stated margin; price service from the condition-gain repair quote; make NAV and the sale quote read one condition basis.
- **Acceptance:** opening NAV equals the net sale quote; one wear tick changes NAV by the wear delta only; used day-0 NAV is within the declared dealer margin; service NAV gain ≤ posted cost; a damaged structure values below a sound one in both views.
- **Coordination:** overlaps CORE_BACKLOG B002/B005/B020/B313/B396/B477 and `core_proposals/01`. Check for an in-progress claim on the scoring/NAV module before editing.

### WP-M02 Cold path: annual cap, one wear constant, real lay-up predicate (P1)
- **Problem:** Cold exposure charges every freezing night all winter; `COLD_WEAR_MULTIPLIER` is 4 while docs say 2; `const automatic = true` makes the lay-up request branch dead.
- **Evidence:** `stone-picker#COLD-EXPOSURE-CAP`, `self-propelled-sprayer#SP-03`, `mulcher#COLD-WEAR-VALUE`, `grain-truck-25t#T25-F06`, `combine-class7#C7-02`.
- **Files:** `machinery-system.ts#applyMachineColdExposure`, `#applyMachineLayUp`, `machinery.ts#machineColdExposureLossPct`, `#COLD_WEAR_MULTIPLIER`.
- **Change:** Persist charged nights per machine-year, zero at 6, reset at rollover; settle the wear constant with the owner (recommend retune to 2 and re-check the cap); make `automatic` a real predicate or delete the branch and notice.
- **Acceptance:** night 7 charges zero while night 6 charges; one charge per day; laid-up machines charge zero; requested units lay up when automatic is off.
- **Coordination:** owner decision needed on 2-vs-4; record it in the plan header before changing the constant.

### WP-M03 Fleet ownership and capability binding (P1)
- **Problem:** Headers/attachments/constructs are validated against catalog ids or the whole catalog instead of owned, delivered, serviceable machines; duplicates of starting-fleet ids are allowed.
- **Evidence:** `corn-header-8row#GH-09`, `skid-loader#SKL-F01`, `skid-loader-bucket#EQ-H2`, `chisel-plow-12ft#COMMON-01`, `irrigation-pivot#PIV-F02`.
- **Files:** `machinery-configure.ts`, `registry-work-order-activation.ts#resolveMachineBinding`, `machine-capability.ts#machineCapabilityVerdict`, `registry/machinery.ts#duplicateEquipmentAcquisition`.
- **Change:** Resolve every binding against `state.machinery.machines`; refuse with `UNKNOWN_MACHINE`/`MACHINE_NOT_DELIVERED`/`MACHINE_LAID_UP`/`MACHINE_OUT_OF_SERVICE`; scope capability to the bound implement; block duplicate starting-fleet ids.
- **Acceptance:** owned+delivered header binds, stamps and wears; catalog-only id is refused with no activation; utility tractor without a construct implement is refused; second chisel-plow buy returns `DUPLICATE_EQUIPMENT`.

### WP-M04 Structure ↔ infrastructure asset linkage (P1)
- **Problem:** The opening barn/bin is a `StructureState` while failure assets have separate ids; links are optional and consumers fall back to `assetId = structureId`, so failures are invisible or under-counted. Yard fuel/water utilities are constants, not persisted assets, and cannot be rebuilt after sale.
- **Evidence:** `grain-bin-and-silo#GB-04`, `barn-and-machine-shed#BS-04`, `fuel-tank-and-water-system#FS-01`, `#FS-04`, `barn-and-machine-shed#BS-03`.
- **Files:** `scenario.ts`, `infrastructure-assets.ts#failedStorageSpoilageFactor`, `#structureProvidesService`, `machinery.ts#YARD_TANK_CAPACITY_L`, `structures.ts#build_structure`, `housing.ts`.
- **Change:** Give structures an explicit `infrastructureAssetId`; require a live serviceable reference; sum (not max) failure counts; read the persisted tank capacity/condition; add build specs for fuel tank and water system; evaluate failed-barn occupancy nightly with a welfare penalty.
- **Acceptance:** failed structure + failed asset removes the published head count; failed bin raises spoilage to 1.25 with `STRUCTURE_FAILED`; after tank sale `refuel` refuses before scheduling; sale-then-build restores deliveries while duplicate build is refused.

### WP-M05 Dryer as a first-class asset (P1)
- **Problem:** `state.dryer` has no acquisition, disposal, NAV, wear, breakdown or repair path and is not a weather-exposed asset, so the bought controller idles.
- **Evidence:** `grain-dryer#GD-06`, `#GD-05`, `#GD-07`.
- **Files:** `state/types.ts#DryerAssetState`, `storage.ts` (`dry_batch`, `refuel_dryer`), `infrastructure-assets.ts#serviceDryer`, `machinery.ts#dryerResaleValueCents`, `automation-effects.ts#autoGrainDrying`.
- **Change:** Model the dryer as an infrastructure asset kind (build/buy, disposal, NAV, wear, breakdown, repair, storm/flood) and require it for the controller.
- **Acceptance:** buying sets the asset and the controller dries at Night; many batches lower condition and a service restores it; selling posts net proceeds once and removes asset + controller.

### WP-M06 Specialty operations and capability scoping (P1)
- **Problem:** `cut_flowers` is advertised with no settlement branch; flower harvest settles as generic `harvest` with the `machine_operator` specialty; `deep_till` accepts any till implement; the potato specialist planter is dominated; sugar-beet lifter breakage is unreachable.
- **Evidence:** `flower-cutter#FC-H1`, `#FC-M2`, `tractors-and-drawbar-implements#F6`, `planters-and-seeding#P2-04`, `root-and-specialty-harvest#F7`.
- **Files:** `scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`, `scheduler/index.ts#SPECIALTY_FOR_OPERATION`, `crop-operations.ts#applyFieldOperationCompletion`, `machine-capability.ts`, `application-constraints.ts#ATTACHMENT_CONSTRUCT_SUITABILITY`.
- **Change:** Either settle `cut_flowers` fully (cooler, labour, bunch lot) or map flower cutting to `harvest`; add crop scoping to the operation; require a subsoiler for deep rips; read catalog construct suitability; add the defoliation pass.
- **Acceptance:** a `cut_flowers` order on corn is refused `CROP_SCOPE_MISMATCH`; flower harvest requires a cutter; a field cultivator is refused for a 45 cm rip; a catalog edit changes the construct gate.

### WP-M07 Repair economy: Night service, routine pricing, affordability (P0)
- **Problem:** Night scheduled service pays a flat fee and fully heals condition, clearing breakdown downtime; emergency feed and Night burst repair post without a cash guard; protected-structure energy silently disappears when cash is short.
- **Evidence:** `equipment/01-tractors-and-drawbar-implements#F1`, `equipment/02-planters-and-seeding#P2-06`, `equipment/04-combines-and-headers#P4-06`, `combine-class7#C7-04`, `equipment/07-forage-harvest-and-storage#P7-03`, `equipment/11-irrigation-and-water-equipment#F3`, `equipment/12-farm-structures-fuel-and-energy#F2`.
- **Files:** `machinery-system.ts#runScheduledMaintenance`, `machinery.ts#machineMaintenanceCostCents`, `agronomy.ts#settleAgronomyCharges`, `protected-cultivation.ts#advanceProtectedNight`.
- **Change:** Restore a bounded service floor (`min(100, condition + 15)`) priced through the repair quote; never clear an active repair's downtime; route every automatic charge through one affordability helper that clamps to cash or posts a payable.
- **Acceptance:** condition-40 machine services once, posts only the bounded quote and resets clocks; a machine with an active repair is not healed; cash never goes negative from an automatic charge.

### WP-M08 Outlet safety and quality refusal gates (P0)
- **Problem:** `seedLotExitGate`, `sprayResidueRefusal`, `potatoOutletGradeDecision` and drought outlet resolution exist but no sale/donation/feed/insurance/salvage/collateral path calls them; contaminated or condemned lots trade normally.
- **Evidence:** `equipment/02#P2-01`, `equipment/03#P3-01`, `equipment/08#F4`, `equipment/11#F1`.
- **Files:** `crop-completion.ts#seedLotExitGate`, `sprayer-hygiene.ts#sprayResidueRefusal`, `market-sale-paths.ts`, `water-rights.ts#droughtOutletLotBlock`, `crop-quality.ts#potatoOutletGradeDecision`.
- **Change:** Call each gate in every lot outlet and in `settledLotPriceCents`; return the registered refusal with an enabling tool; stamp the producing state.
- **Acceptance:** residue-0.15 lot is refused until paid cleanout; drought-severity-1 lot is refused or zero-payable; a sample potato is refused at the processor; a clean lot sells at the unchanged quote.

### WP-M09 Spills, cleaning and combustion-risk recovery (P1)
- **Problem:** Spill recorders have no writer, implement fouling/cleaning has no registered tool, and the dust-sweep cleanup that clears a bin refusal is unreachable.
- **Evidence:** `equipment/01#F3`, `equipment/03#P3-02`, `equipment/05#P5-01`, `equipment/01#F2`, `equipment/06#P6-01`.
- **Files:** `machinery.ts#recordMachineSpill`, `sprayer-hygiene.ts#recordBoomSpill`, `crop-haul.ts#recordHaulSpill`, `machinery-logistics.ts#cleanImplementToolEntry`, `infrastructure-assets.ts#cleanStorageStructure`.
- **Change:** Wire real triggers (breakdown release, boom strike, haul loss), expose paid containment/cleanup with once-keys, register `clean_implement`, fold fouling into fuel/wear uplift, and add `manage_storage {action:'clean_bin'}`.
- **Acceptance:** a forced spill records exactly one entry, alerts, posts cleanup once and stores `cleaned: true`; ≥0.5 fouling refuses work until a 2,500¢ cleanout; a dust-refused bin is cleaned for 7,500¢ and the explosion roll drops.

### WP-M10 Calibration: one authority, right machine (P1)
- **Problem:** Baler settlement reads the tractor, not the baler; new machines are overdue from day 0; spray notices are skipped while fuel uplift is still charged; many implements have no calibration branch.
- **Evidence:** `equipment/07#P7-01`, `planter-16row#NEW-CAL-DEBT`, `planter-8row#PL-F01`, `equipment/04#P4-07`, `equipment/13#F3`.
- **Files:** `forage.ts#applyForageWorkOrderCompletion`, `calibration.ts#balerCalibrationLossPct`, `tools/registry/machinery.ts` (delivery stamp), `machinery-system.ts#createMachinerySystem`.
- **Change:** Resolve the working implement; stamp delivery calibration (or treat never-calibrated new machines as calibrated until the first interval); move notice branches before the guard; add or document the missing routines.
- **Acceptance:** a calibrated baler behind a worn tractor takes no 6% loss; first planting after purchase has no population error; every priced calibration loss has a matching notice.

### WP-M11 Harvest chain seams (P1)
- **Problem:** The opening combine has no grain-tank capacity, the tank counter is capped while the full lot is minted, the rock trap has no writer, grain-path cleanout has no caller, the bale order is created before windrow readiness, the full-store preflight is bushel-only, and the flower cooler gate is advisory.
- **Evidence:** `equipment/04#P4-01`, `#P4-02`, `#P4-03`, `#P4-04`, `baler-hay-equipment#WET-WINDROW-FUEL`, `beet-defoliator-lifter#BEET-02`, `flower-cutter#FC-M1`, `potato-harvester-2row#HARV-01`, `#HARV-02`.
- **Files:** `scenario.ts#buildStartingState`, `crop-completion-harvest.ts` (448-500, 690-710), `machinery-logistics.ts#unloadGrainToolEntry`, `harvest.ts#recordGrainPathCleanout`, `registry-work-order-forage.ts`, `forage.ts`.
- **Change:** Stamp tank capacity, align mint/unload units, add rock-trap and cleanout seams, queue bale orders on windrow readiness, make the preflight unit-aware (cwt root stores), call the cooler gate before booking, add a root-harvest contractor service.
- **Acceptance:** opening combine blocks at 350 bu and unloads; curing windrow queues with no fuel draw; full clamp re-queues the lift with the stand intact; over-capacity flower cut queues with no lot.

### WP-M12 Weather, protected cultivation and predation enclosure (P1)
- **Problem:** Protected-cultivation multipliers ignore structure condition; the 20-structure cap is an invariant throw only; predation risk ignores failed fence/gate and silently stops at 24 lifetime events; Night prices pre-decay hygiene.
- **Evidence:** `equipment/12#F1`, `#F3`, `equipment/14#F1`, `#F2`, `#F3`.
- **Files:** `protected-cultivation.ts#protectedYieldFactor`, `#frostBufferC`, `predation.ts#predationRisk`, `#advancePredationNight`, `state/invariants-extra.ts`.
- **Change:** Persist the installed structure id, scale benefit by condition, check the cap before posting; derive enclosure service from fence/gate assets; keep a bounded history without bounding the mechanic; compute risk after hygiene decay.
- **Acceptance:** condition-100 greenhouse keeps 1.35x and its buffer, a failed one grants neither and names `repair_structure`; the 21st build is refused with no cash spent; a failed fence raises nightly risk; a herd with 24 old events can still suffer a kill.

### WP-M13 Storage and cooler regimes (P2)
- **Problem:** `clampHoldDays` is never consumed, flower harvest stamps cooler setpoints without reserving capacity or linking the lot, holding alerts fire after the window, and `curingDays` has no cure stage; root lots skip failed-structure spoilage and the 13-16 C cure band is penalised as warm.
- **Evidence:** `equipment/08#F2`, `#F3`, `#F8`, `#F9`, `root-storage-cellar#RC-03`, `#RC-04`.
- **Files:** `storage.ts#store_root_crop`, `crop-quality.ts#advanceStoredCropQuality`, `#rootCellarConditionMultiplier`, `crop-completion.ts#applyFlowerHarvestCompletion`, `infrastructure-assets.ts#flowerCoolerLoadBunches`.
- **Change:** Apply a clamp-window multiplier/alert, gate flower harvest on cooler capacity and stamp the structure id, alert at ~80%, persist and enforce a cure phase with its band, and multiply root decay by `failedStorageSpoilageFactor`.
- **Acceptance:** day 11 of a 10-day clamp raises loss/alert; full cooler queues the lot without cooler stamps; 14 days at 14 C then hold at 7 C rots less than 30 days at 14 C.

### WP-M14 Caller-declared physical state → derived state (P2)
- **Problem:** `clampCondition:'protected'` grants free frost immunity, `inspect_pivot` writes free uniformity, cellar temperature/humidity are caller truth, and an unclean spray override rewrites the residue record.
- **Evidence:** `equipment/08#F1`, `equipment/11#F2`, `equipment/03#P3-04`, `root-storage-cellar#RC-05`.
- **Files:** `tools/registry/storage.ts#store_root_crop`, `crop-quality.ts#applyRootFrostExposure`, `tools/registry/field-work.ts#inspect_pivot`, `crop-operations.ts#applySprayWorkOrder`.
- **Change:** Derive physical state from persisted sensors/structure condition; ignore or refuse caller labels; route paid actions through their seams; keep prior residue in history on override.
- **Acceptance:** a `protected` label with a warm cellar is ignored and frost loss applies; uniformity requires paid service; an override preserves the prior mode and changeover gate.

### WP-M15 Readout/authority convergence and dead-helper cleanup (P2)
- **Problem:** Status, alert and settlement recompute the same quantity from different inputs (combine settings, lodging, greenhouse disease, cure forecast, bin prep freshness, diesel quote); many exported helpers have no consumer or a duplicate authority exists.
- **Evidence:** `grain-header-20ft#GH-01`, `#GH-02`, `greenhouse#G2-02`, `potato-harvester-2row#HARV-03`, `grain-bin-and-silo#GB-02`, `#GB-06`, `equipment/01#F9`, `equipment/06#P6-03`.
- **Files:** `observe-alerts.ts`, `machinery.ts#COMBINE_SETTING_WINDOWS`, `harvest.ts#combineLossFromSettings`, `greenhouse-climate.ts`, `crop-quality.ts#potatoFieldCureForecast`, `storage-logistics.ts`, `upkeep.ts#assetDebtHaircutPct`.
- **Change:** Persist each quantity once and read the same row in status/alert/settlement; for every duplicate authority pick one owner or delete the duplicate and the corresponding lat claim; apply the NAV haircut or remove it.
- **Acceptance:** a stand lodged on day N is still priced on day N+2; a stony field's forecast and settled cure agree; deleting a duplicate changes no seeded outcome; lat claims and runtime agree.

### WP-M16 Consumable capacity and haul accounting (P2)
- **Problem:** Tank/hopper/seed-buffer capacities are metadata that never bind a pass; road haul burns one-way distance; payload math uses 56 lb/bu for every crop; truck capacity rounds differently from the gate; freight is charged at booking and not reversed.
- **Evidence:** `pull-type-sprayer-60ft#WATER-BUFFER-MISSING`, `lime-capable-spreader#LIME-HOPPER-CAP`, `planter-16row#SEED-BUFFER-CLAIM`, `grain-truck-25t#T25-F01`, `#T25-F02`, `#T25-F07`, `equipment/05#P5-03`.
- **Files:** `application-constraints.ts`, `sprayer-hygiene.ts`, `registry-work-order-lime.ts`, `machinery-system.ts#roadHaulBurnL`, `crop-haul.ts#haulLoadGate`, `elevator.ts#truckCapacityBu`.
- **Change:** Add persisted tank/hopper state, debit per pass and queue a named refill; burn round-trip distance; thread published test weight into gate and load count; share one floored capacity helper; bind freight to the order and reverse on cancellation.
- **Acceptance:** an order above one hopper splits into priced refill passes; wheat is refused at fewer bushels than corn; 893 bu is never a legal load while 892 is; cancelling a haul reverses freight exactly once.

### WP-M17 Refusal recovery paths and cancellation reversal (P2)
- **Problem:** Several refusals name enabling tools that are unregistered or cannot clear the condition (`TENDER_CLEANOUT_REQUIRED` → configure_machine, trailer cleanout, dryer repair, wet-bale drying, `SENSOR_DRIFT_DUE` → recalibrate_sensor); cancelling an active plant order loses dispatch-consumed seed.
- **Evidence:** `equipment/02#P2-05`, `equipment/05#P5-02`, `equipment/06#P6-02`, `equipment/14#F4`, `equipment/02#P2-03`.
- **Files:** `registry-work-order-planting.ts`, `crop-haul.ts#trailerCarryoverBlocked`, `infrastructure-assets.ts#serviceDryer`, `forage.ts#forageLotSaleBlockReason`, `sensor-irrigation.ts`, `scheduler.ts#cancel_work_order`.
- **Change:** Register or rename each named action; expose the paid recovery; reverse consumed inputs and fees on cancel/refusal.
- **Acceptance:** every refusal can be cleared by the named tool and a wrong tool does not clear it; cancelling after dispatch restores seed and reverses the entry exactly once.

### WP-M18 Fuel/water utilities, TMR tank and phantom attachment tanks (P1)
- **Problem:** Loader attachments get a phantom 70 L tank though catalog capacity is null; `mix_tmr` burns a hardcoded 100 L tank it never stamps, so `refuel` refuses the TMR wagon and the ration loop dead-ends.
- **Evidence:** `tmr-mixer#TMR-F01`, `skid-loader-bucket#EQ-M2`, `skid-loader-forks#EQ-M2`, `skid-loader-blade#EQ-M2`.
- **Files:** `machinery.ts#loaderFuelStamp`, `#defaultFuelCapacityL`, `machinery-system.ts#createMachinerySystem`, `registry/inputs.ts` (`mix_tmr`).
- **Change:** Stamp a tank only from a positive catalog capacity; give the TMR wagon a real tank (or draw from its tractor) and stamp it when mixing.
- **Acceptance:** mix → drain → refuel → mix succeeds; refuel on an attachment is refused `NO_FUEL_TANK`; a null-tank implement never burns fuel.

### WP-M19 Zoned commit parity (P2)
- **Problem:** Zoned weed/stone/mulch commits apply only a zone factor, skipping tool decisions, timing injury, resistance stamps, trample and compaction; species seed-return helpers have no caller; a standless field is priced as corn.
- **Evidence:** `equipment/13#F1`, `#F2`, `#F4`.
- **Files:** `scheduler/zone-commit.ts#applyProportionalFieldEffect`, `crop-operations.ts#mechanicalSeedbankAfter`, `application-constraints.ts#weedSeedReturnShare`.
- **Change:** Compute order-level decision/timing/resistance once and apply per zone (`factor^fraction`, injuries × fraction, stamp on the final zone); wire the species model or document the scalar; refuse or neutralise standless passes.
- **Acceptance:** a zoned hoe pass on broadcast corn books the same injury and resistance as whole-field; a blocking species escape banks more than a cosmetic one.

## 5. Suggested session split (parallel-safe)

| Sub-session | Work packages | Rough share |
|---|---|---|
| S1 - Value & settlement | WP-M01, WP-M07 | 30% |
| S2 - Fleet binding & structures | WP-M03, WP-M04, WP-M05, WP-M18 | 25% |
| S3 - Live mechanics | WP-M02, WP-M06, WP-M10, WP-M11, WP-M12 | 30% |
| S4 - Cleanup & parity | WP-M09, WP-M13, WP-M14, WP-M15, WP-M16, WP-M17, WP-M19 | 15% |

S1 must land before S2's NAV acceptance tests are meaningful. S3 and S4 are
independent of each other. No two sub-sessions should edit the same file;
`machinery.ts` and `machinery-system.ts` are touched by several WPs - assign file
ownership per sub-session or serialise those WPs.

## 6. Coordination and deferral notes

- Before starting a WP, check `gameplay_ux_reports/CORE_BACKLOG.json` for an
  `in-progress`/claimed status on the overlapping items (B002/B005/B020/B288/B292/
  B296/B313/B328/B336/B396 etc.) and `git status` for modified files. If another
  session is editing that area, **defer the WP to the back of your queue** and pick
  an unclaimed WP instead; re-check before retrying. See
  `00-coordination-and-deferral-protocol.md`.
- `core_proposals/03` already covers the backlog view of machinery/labour; do not
  duplicate its proposals - link them.
- Owner decisions pending: cold wear constant 2 vs 4; beet co-op contract as gate
  or documented fallback; dryer as asset kind; duplicate starting-fleet purchases;
  TMR top-dress health intent; subsoiler uptake claim.

## 7. Definition of done

- Every P0/P1 WP has a landed change, a targeted test (positive + negative
  scenario from the WP) and a re-read of the named audit confirming the finding is
  closed or explicitly reclassified.
- Only targeted checks are run (`biome` on touched files, the specific test
  files); never the full suite or full check chain.
- `prompt_results/_rerun/completed.log`-style bookkeeping: record each closed
  finding id and audit path in the session's own progress note.
