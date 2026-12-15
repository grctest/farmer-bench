# Consequence audit — root and specialty harvest

Audit consequences of misconfigured, delayed, weather-exposed, contaminated or broken root and specialty harvest equipment. Follow scope refusal, root bruising, defoliation timing, stone/soil damage, flower cut timing and cold-chain through grade, buyer rejection, disposal, ledger and NAV.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text as current truth.
2. Work source-first. Read current equipment catalog, root-quality, flower-quality and harvest source before `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for clamp/root-cellar carryover and `realism_v1` for zoned fields.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls/hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Each finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions. Worst-case chains must reach a bounded terminal state.
7. Prior `prompt_results/` are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each prior finding as resolved (with implementing source symbol) or still-open with current evidence; do not re-assert a gap that a verified new gate now closes.

## 2. Scope and per-asset coverage matrix

Catalog ids are equipment ids; opening instances share `machineId` and `equipmentId`, purchased units get a generated `machineId`. `potato_planter_4row` is already audited in prompt 02 and is a stand-quality coupling path only, not a scoped asset here.

| Asset / current id | Required coverage | Upkeep, calibration, cleaning, winterization | Failure, spread and recovery focus |
|---|---|---|---|
| Potato harvester `potato_harvester_2row` | `harvest`; tractor mount; 150 hp; 1.8 m; 2 ac/h; scope `potato`; 35-day lead | Inspect digger chain/shakers, clean soil and prior-crop tubers, calibrate depth, grease and winterize | Wrong crop/scope, root damage/bruising, stone/soil damage, frost/weather exposure, cure/blight grade loss, specialist downtime and buyer rejection |
| Beet defoliator + lifter `beet_defoliator_lifter` | `harvest`; tractor mount; 200 hp; 3 m; 2.5 ac/h; scope `sugar_beet`; 42-day lead | Inspect defoliator blades/lifter, clean soil, calibrate top/lift depth, winterize | Wrong defoliation timing, poor topping, soil/stone damage, holding-window and frost loss, sugar/tare grade cap, long lead-time downtime |
| Flower cutter `flower_cutter` | `harvest`, `cut_flowers`; tractor mount; 55 hp; 2.4 m; 2.5 ac/h; scope `cut_flowers`, `sunflower_flowers`; 7-day lead | Inspect cutting bar/bunching wagon, sanitize and sharpen, clean between crops, winterize | Wrong crop/scope or grain-combine fallback, early/late cut, missed grade window, cooler/cold-chain failure, cull and buyer refusal |

Every row must explicitly decide immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement. Do not collapse the three specialist assets into generic harvest.

## 3. Design reading and exact source anchors

- Catalog/opening: `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#parseEquipmentCatalog`; `src/farmbench/engine/scenario.ts#buildStartingState`.
- Scope/activation: `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#headerCoversCrop`; `src/farmbench/engine/application-constraints.ts#headerCompatibilityForCrop`; `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`; `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`, `#SPECIALTY_FOR_OPERATION`.
- Root damage/soil: `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct`, `#stoneDamageProbability`, `#stoneBruiseRiskPct`, `#isStoneSensitiveCrop`, `#STONE_CEILING_BY_CROP`, `#compactionUplift`; `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`, `#daysBeforeMaturityForStand`, `#estimateHarvestMoisture`, `#potatoBlightProtectantWindow`.
- Root quality/holding: `src/farmbench/engine/crop-quality.ts#potatoCureOutcome`, `#potatoFieldCureForecast`, `#potatoBlightQuality`, `#potatoBlightTimingAdjustment`, `#sugarBeetQuality`, `#sugarBeetGradeForMeasuredQuality`, `#SUGAR_BEET_QUALITY_BANDS`, `#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`, `#rootHoldingWindowStatus`, `#rootHoldingAlerts`, `#rootFrostExposureLossPct`, `#applyRootFrostExposure`, `#specialtyCropBand`, `#specialtyCropEconomicsBand`, `#produceHoldingLoss`, `#advanceStoredCropQuality`.
- Flower cut/cold chain: `src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows`, `#flowerHarvestReady`, `#createFlowerCuttingState`, `#FLOWER_GRADES`, `#FLOWER_STEMS_PER_BUNCH`, `#isFlowerCropId`, `#isFlowerLot`; `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`, `#evaluateFlowerQuality`, `#advanceFlowerQuality`, `#flowerLotGrade`, `#NO_COOLER_TEMPERATURE_C`, `#NO_COOLER_RH_PCT`; `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`, `#flowerCoolerCapacityGate`, `#buildFlowerCoolerStructure`.
- Flower demand/disposal: `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`, `#floristDemandCapBunches`, `#flowerEnterpriseBudget`, `#FLORIST_DEMAND_MIN_BUNCHES`, `#FLORIST_DEMAND_MAX_BUNCHES`; `src/farmbench/engine/harvest.ts#harvestToInventory`.
- Root storage/capacity: `src/farmbench/engine/storage-logistics.ts#rootOccupancyCwt`, `#rootStructureConditionFactor`, `#fundRootStore`, `#nextRootStructureId`, `#storageCapacityAvailable`, `#consumeInventoryQuantity`, `#transferGrainLot`; `src/farmbench/engine/elevator.ts#assertLotSaleable`.
- Wear/failure/repair/value: `src/farmbench/engine/machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard`, `#machineGrounded`, `#machineWorkRateFactor`, `#machineHoursUntilService`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`, `#repairMachine`, `#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#resaleValueAtCondition`, `#auctionRealisedGrossCents`; `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`.
- Settlement: `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `#harvestDelayDays`; `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Fouling, hire, fire, spill and entry hardening: `src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry`, `#implementFoulingPct`; `src/farmbench/engine/shop.ts#quoteCustomHireReplacement`; `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowAvailable`; `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition`, `#settleMachineSpills`; `src/farmbench/engine/machinery.ts#recordMachineSpill`, `#cleanMachineSpill`; `src/farmbench/engine/infrastructure-assets.ts#authorizeStorageEntry`, `#drainageRunoffStampsFor`.

## 4. Numbered causal chain

1. **Baseline** — record harvester ids, condition/hours/service, attachment/depth settings, lead times, field crop/stones/soil/moisture/weather, root or bunch lot ids, cooler/cellar capacity, demand and opening NAV.
2. **Trigger** — name the reachable wrong-crop/scope, timing, bruising, defoliation, stone, weather/frost, cold-chain, breakdown or contamination trigger and its public tool/Night path.
3. **Immediate effect** — identify the first persisted implement/order/field/lot/cooler/safety/liability mutation.
4. **Delayed degradation** — derive holding-window loss, frost/cure/blight grade decline, flower grade decay, rot, wear, fuel, downtime and debt with bounds and integer units/cents.
5. **Spread** — trace the real coupling to tractor, root cellar/cooler, other lots, fields, florist demand, workers, contractors and shared capacity; worst-case rejection cascades into unsellable inventory.
6. **Persistence** — prove what survives ticks, phases and crop years for wear, repair debt, lot grade/contamination, holding clocks, cooler state and buyer standing.
7. **Observation** — identify the first actionable scope, holding-window, frost, bruise, moisture, cooler, demand or breakdown alert with cause, severity, ids, deadline and enabling tool.
8. **Recovery** — identify re-cut, re-lift, cure, cool, sort/cull, regrade-at-gate, repair/parts, custom hire or replacement; prove bounded, once-only effect.
9. **Value and refusal** — trace root/flower lot grade and implement resale/auction from the same persisted quality/safety truth; buyers, florists and end uses can refuse or downgrade.
10. **Settlement** — reconcile lot creation/removal, cull, fees, fuel, repair, cash, receivables, liabilities and NAV exactly once under dual hooks/replay.
11. **Bypass attempts** — try caller crop/grade labels, combine/mower fallback, lot relabel/split, alternate buyer, donation, feed diversion, insurance, salvage, forced sale and ownership transfer.
12. **Verdict** — classify each chain and overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for root and specialty harvest |
|---|---|
| 1. Triggerable and reachable | Public harvest/configuration/maintenance/Night paths reach every scope, timing, bruise, stone, weather, cold-chain and breakdown case for all three assets. |
| 2. Immediate and stateful | First effect changes persisted implement/order/field/lot/cooler/safety/liability state. |
| 3. Progressive and bounded | Holding, frost, cure, blight, flower decay, wear and debt worsen under explicit clamps and integer settlement. |
| 4. Propagating | Real paths reach tractor, cellar/cooler, lots, fields, florist demand, workers, contractors and shared capacity. |
| 5. Persistent | Wear, repair debt, lot grade/contamination, holding clocks, cooler/failure state and demand standing survive documented boundaries. |
| 6. Observable and actionable | Scope, timing, frost, bruise, moisture, cooler, demand and repair alerts disclose cause, severity, ids, deadline and enabling tool before loss. |
| 7. Recoverable at real cost | Re-cut/cure/cool/sort/cull, repair, custom hire and replacement are reachable, bounded and charged once without free full-value restoration. |
| 8. Valued and refused correctly | Root and flower outlets and implement sale/collateral consume the same grade, contamination, safety and condition truth; no caller upgrade. |
| 9. Settled and durable | Lots, cull, fuel, repair, cash, receivables, liabilities and NAV post once and survive replay/year rollover. |
| 10. Repeatable and economical | A second season terminates without harness faults; guards fail safely and support cost is separate from economic viability. |

For every gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failure and delayed-consequence coverage

### Required upkeep matrix

- Service specialist hour/odometer clocks; verify 35-day and 42-day acquisition leads do not create phantom next-season capacity.
- Calibrate tractor `tyres` and digger/lift/defoliation depth where a live seam exists; report missing specialized calibration rather than inventing it.
- Clean soil, tubers and prior-crop residue from digger chains and lifters; sanitize flower cutting bars between crops; verify `cleanImplementToolEntry`/`implementFoulingPct` refusal, cost posting and history preservation rather than asserting a gap.
- Winterize hydraulic/electrical systems and inspect stoneshields, blades and bunching wagon; prove cold exposure and lay-up readiness.
- Audit root cellar condition (`rootStructureConditionFactor`), `rootOccupancyCwt`, flower cooler capacity/gates and shop parts as recovery capacity.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Fail digger chain, lifter, defoliator or cutting bar; verify order pause, long lead-time downtime and safe rebinding. |
| Misuse | Lift stony/saturated ground, top too early/late, cut flowers before the grade window or overload the bunching wagon. |
| Wrong configuration | Bind a grain combine/corn header/generic mower to a flower cut, use out-of-scope crop, omit configure stamps or forge depth. |
| Contamination | Mix blighted/rotten roots, soil/stone debris or off-grade bunches into clean lots; trace persistence and refusal. |
| Fire | Verify the implemented fire path (`rollMachineFireIgnition` → `applyMachineFireDamage` → `settleMachineFireCleanup`) with refusal/ignition gate, idempotent cleanup, cost posting and history preservation; do not assert absence. |
| Spill | Verify the implemented spill seam (`recordMachineSpill` → `cleanMachineSpill` → `settleMachineSpills`) with containment, cleanup and idempotency; burn alone is not a spill. |
| Structural | Break digger, lifter, defoliator, cutting bar or mount; verify condition, safe gating, downtime and repair cost. |
| Safety | Test qualification, fatigue/injury, PPE, rotating digger/defoliator exposure and cooler handling; verify incident/availability. |

### Delayed degradation and spread

Prove or refute: bruised roots lose grade into cure and cellar; missed holding windows and frost impose persistent loss; poor defoliation lowers sugar/tare grade; stone strikes damage implements and crop; cut flowers outside the window or without cooling decay to cull before sale; a single specialist breakdown consumes shared crew slots and misses the only window. Worst-case snowball: long-lead breakdown → missed window → weather-exposed roots → cellar rot → buyer rejection → no alternative outlet.

### Year-boundary checks

At day 365/year rollover verify no reset of wear, repair debt, lot grade/contamination, holding clocks, clamped roots, cooler state, cull history or receivables. Degraded specialty lots and idle specialist capacity must remain in the next crop year.

## 7. Observation, recovery, valuation and anti-laundering

- Identify earliest actionable observations for scope refusal, maturity/cut window, holding-window alerts, frost, stone/bruise, cooler temperature/RH, demand cap and breakdown; verify `enablingTool` resolves.
- Compare re-cut/re-lift, cure, cool, sort/cull, repair with parts, custom hire and replacement. Reconcile fuel, labor, parts, fees, downtime and lot quantity changes.
- Trace root/flower lot grade and implement `resaleValueAtCondition`/`auctionRealisedGrossCents`. Test bruised, blighted, frosted, off-grade, contaminated, damaged and leased/liened assets and lots.
- Attempt to erase grade loss by caller crop/grade, combine/mower fallback, lot relabel/split, alternate buyer, donation, unsafe feed diversion, insurance, salvage, forced sale or year rollover. The same gate must apply.
- Verify deterministic lot ids, `assertLotSaleable` and grade-cap helpers prevent duplicate cull, double sale or double settlement under Night/completion/replay.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Bind combine/mower or out-of-scope crop to flower/root harvest | Scope refusal or verified loss/dockage; no silent fallback. |
| N2 | Lift stony ground or top outside the window | Bruise/stone and grade/timing consequences persist and are observable. |
| N3 | Expose roots to frost or hold past the window | `rootFrostExposureLossPct`/holding loss reaches persisted grade and buyers. |
| N4 | Cut flowers off-window or without a cooler | `flowerHarvestGrade`/cold-chain decay to cull; florist demand refuses. |
| N5 | Break a specialist implement in its only window | Pause, 35/42-day parts lead, missed window and capacity loss post once. |
| N6 | Mix contaminated/rotten output into a clean lot | Lot truth and refusal persist across cellar/cooler and year. |
| N7 | Carry degraded lots and specialist debt across rollover | No silent regrade/reset or weaker-outlet laundering. |
| N8 | Repair, resell or pledge a damaged specialist implement | Sale/collateral reflects condition/history without NAV compounding. |
| P1 | Correct scope, timing, depth and clean field | Higher grade/lower loss for real upkeep and lead-time cost. |
| P2 | Prompt cure/cool/sort and repair | Bounded paid recovery preserves residual quality without minting value. |
| P3 | Clean and winterize specialist equipment | Lower weather/cold loss and valid next-season capacity. |
| N9 | Foul an implement and force fire/spill before the window | Fouling refusal, ignition gate, containment quote and idempotent history post once; `customHireWindowAvailable` governs replacement. |

Every finding must include its own positive/negative pair with exact calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Primary scope is the potato harvester, beet defoliator/lifter and flower cutter; `potato_planter_4row`, tractors, cellars, coolers, florist demand and markets are coupling paths only.
- Do not invent scope, bruise, defoliation, cold-chain, fire/spill or buyer behavior. Dynamic purchased ids come from state.
- Distinguish catalog `equipmentId`, instance `machineId`, configure/attachment stamps, crop id, lot id and root/cooler structure ids.
- Do not count helpers/notices/capabilities as live without callers or use old plans/prior audits as current proof; verify the current catalog actually contains `flower_cutter`.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/equipment/08-root-and-specialty-harvest/`:

- `README.md` with scope, run identity, evidence classes, overall verdict, separate technical/economic results and caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`.
- `causal-chain-matrix.md` with exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` with Critical/High/Medium/Low findings, exact file/symbol fixes and positive/negative regressions.
- `verification.md` with source-derived checks, authorized probes if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows; worst cases must show chain-reaction degradation and snowballing without silent reset.
