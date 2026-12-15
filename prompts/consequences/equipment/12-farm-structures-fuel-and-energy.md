# Consequence audit — farm structures, fuel and energy

Audit consequences of decayed, storm-damaged, flooded, leaking, unfueled or powerless fixed farm assets. Follow barn, machine shed, hopper bin, fuel tank, water system, protected cultivation and energy/power assets from public action through shelter loss, spoiled contents, contamination, outage, repair, refusal, ledger and NAV.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Treat `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old audit text to establish current status.
2. Work source-first. Read current scenario, infrastructure, power, fuel and protected-cultivation source before consulting `prompt_results/`. Prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for year-boundary claims and `realism_v1` only where its extra seams matter.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and positive/negative regressions.
7. Prior `prompt_results/` are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each prior finding as resolved (with implementing source symbol) or still-open with current evidence; do not re-assert a gap that a verified new gate now closes.

## 2. Scope and per-asset coverage matrix

The first six assets are `scenario.ts#STRUCTURES` entries; greenhouse/high_tunnel/nursery/cold_frame are `PROTECTED_STRUCTURES` kinds; solar/wind/digester and generator are separate seam assets. Keep these state models distinct.

| Asset / current id | Required coverage | Upkeep, calibration, cleaning, winterization | Failure, spread and recovery focus |
|---|---|---|---|
| Barn `barn` | Structure, 2,000 sq_ft, condition 70, 2,500,000¢; `FAILED_BARN_CAPACITY_LOSS_HEAD` | Inspect/repair, storm/flood protection (`protectAssetsFromFlood`), hygiene, lay-up cover | Roof/weather damage, shelter loss to livestock, capacity loss, condition/resale decay, repair cost, persistence |
| Machine shed `machine_shed` | Structure, 3,000 sq_ft, condition 70, 2,000,000¢; `SHED_SQ_FT_PER_IMPLEMENT` | Inspect/repair, lay-up capacity (`layUpCoverActive`), storm/flood protection | Lost cover → cold/storm machine damage, capacity shortfall, decay, repair/resale and year persistence |
| Grain bin (hopper) `grain_bin_hopper` | Structure, 1,000 bu, condition 70, 800,000¢; linked `grain_bin` asset | Inspect/repair, `failedStorageSpoilageFactor`, protect contents from weather/flood | Failed bin spoils stored grain, buyer downgrade/refusal, repair and NAV write-down |
| Fuel tank `fuel_tank` | Structure, 2,000 L, condition 80, 300,000¢; opening diesel lot `L-001` | `dieselQuoteCentsPerL`, `fuelBurnAgainstReserve`, `scheduleFuelDelivery`, inspect/repair, storm/flood protection | Leak/spill/fire, contaminated or winter-grade fuel, dry reserve gating work, contamination spread, cleanup liability, repair/resale |
| Water system `water_system` | Structure, 1 farmstead, condition 70, 500,000¢; `waterSystemStatus` | Inspect/repair, freeze/trough protection, storm/flood protection | Supply failure to crops/livestock/milking, freeze, decay, repair/resale and persistence |
| Perimeter fence `perimeter_fence` | Structure, 40 ac, condition 60, 400,000¢ | Inspect/repair, `HOUSING_SQ_FT_PER_HEAD`-adjacent bundling, storm/flood protection | Failed enclosure → livestock escape/predation (`predationRisk`), compliance, repair/resale |
| Protected cultivation `greenhouse`, `high_tunnel`, `nursery`, `cold_frame` | `PROTECTED_STRUCTURES`, `ProtectedStructureKind`, `MAX_PROTECTED_STRUCTURES` | `enableGreenhouseClimate`, `advanceGreenhouseNight`, `protectedYieldFactor`, inspect/repair, flood protection | Climate failure, humidity/temperature disease, storm damage, shelter loss to crops, repair/refusal |
| Energy assets `solar`, `wind`, digester, generator | `ENERGY_TECHNOLOGIES`, `buildDigester`, `generatorUsable`, `powerAvailable` | Service automation/generator, `installedAutomationLoadKw`, scheduled maintenance | Outage, low reserve, lost automation/cooling/milking, low generation, decommission liability, valuation |

All rows must explicitly cover structural condition decay, weather/fire/flood damage, shelter loss, repair cost, insurance/refusal and year-boundary persistence.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Opening structures: `src/farmbench/engine/scenario.ts#STRUCTURES`, `#buildStartingState`; `src/farmbench/engine/state/storage-state.ts#StructureState`.
- Weather/flood/construct: `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`, `#protectAssetsFromFlood`, `#applyFloodAssetExposure`, `#STRUCTURE_DAMAGE_EVENT_IDS`, `#MAX_STORM_STRUCTURE_DAMAGE_PCT`, `#MAX_FLOOD_EXPOSURE_DAMAGE_PCT`, `#STRUCTURE_BUILD_SPECS`, `#buildFixedStructure`, `#buildGrainBinStructure`, `#applyStructureConstruction`, `#CONSTRUCT_CONDITION_GAIN_PCT`, `#SANDBAGGING_COST_CENTS`, `#failedStorageSpoilageFactor`, `#barnCapacityLossHead`, `#FAILED_BARN_CAPACITY_LOSS_HEAD`.
- Repair: `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries`; `src/farmbench/tools/registry/structures.ts#structuresToolEntries`; `src/farmbench/engine/machinery.ts#applyStructureConditionWrite`, `#resaleValueAtCondition`, `#auctionSettlement`.
- Fuel: `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L`, `#fuelBulkDiscountRate`, `#fuelDeliveryCostCents`; `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#FUEL_TANK_RESERVE_L`; `src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery`, `#refuelToolEntry`.
- Spill/incident: `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`, `#openIncident`, `#respondToIncident`, `#advanceIncidentsNight`, `#applyPlaybookAssetEffect`, `#incidentAlerts`. Verify the implemented fuel-tank leak path (fuelTankLeakLitres -> applyFuelTankLeakReserve -> fuelTankLeakSettlement) with refusal path, idempotency, cost posting and history preservation rather than asserting a gap.
- Protected cultivation/greenhouse: `src/farmbench/engine/protected-cultivation.ts#PROTECTED_STRUCTURES`, `#advanceProtectedNight`, `#protectedYieldFactor`, `#buildProtectedStructure`, `#ProtectedStructureKind`; `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate`, `#advanceGreenhouseNight`, `#greenhouseDiseaseFactor`, `#disableGreenhouseClimate`; `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`; `src/farmbench/engine/water-operations.ts#waterSystemStatus`.
- Power/energy: `src/farmbench/engine/power-system.ts#powerAvailable`, `#advancePowerNight`, `#reportGridOutage`, `#reportStormGridOutage`, `#generatorUsable`, `#lowGeneratorReserveAlert`, `#installedAutomationLoadKw`, `#MAX_OUTAGE_DAYS`, `#GENERATOR_FAILED_CONDITION_PCT`, `#settlePowerExport`; `src/farmbench/engine/diversified-enterprises.ts#ENERGY_TECHNOLOGIES`, `#buildDigester`, `#settleEnergyContracts`.
- Settlement: `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Fuel-leak, fire, spill, greenhouse and load-shedding hardening: `src/farmbench/engine/machinery.ts#fuelTankLeakLitres`, `#applyFuelTankLeakReserve`; `src/farmbench/engine/fuel-pricing.ts#fuelLotExitGate`, `#tankLeakLossLitres`, `#fuelTankLeakSettlement`; `src/farmbench/engine/scenario.ts#OPENING_DIESEL_LOT`; `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition`, `#settleMachineFireLoss`; `src/farmbench/engine/greenhouse-climate.ts#GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS`; `src/farmbench/engine/power-system.ts#POWER_LOAD_SHEDDING_MODE`; `src/farmbench/engine/infrastructure-assets.ts#applyStorageExplosion`, `#applyStorageCombustionNight`, `#authorizeStorageEntry`.

## 4. Numbered causal-chain method

1. Record structure ids, condition/resale, storm/flood stamps, linked infrastructure assets, stored lots, fuel grade/reserve, clock phase and opening NAV.
2. Name the reachable omission, weather exposure, flood, leak/spill, contamination, outage or repair delay and its public trigger.
3. Identify the first persisted structure, asset, storage, fuel, power, crop/livestock, safety or liability mutation.
4. Derive condition decay, weather write-down, spoilage, reserve depletion, outage hours, repair/decommission debt and clouded insurability with bounds.
5. Trace spread to stored grain, livestock shelter, machines under cover, automation/irrigation/milking, water, neighbors and shared crew capacity.
6. Prove persistence across ticks/phases/years for condition, storm/flood stamps, spoilage, contamination, outage, debt and damaged output.
7. Identify the first observation with cause, severity, affected ids, deadline and enabling recovery.
8. Identify paid recovery: repair/rebuild, protection, cleanup, refuel/grade correction, generator service or replacement; prove once-only bounded effects.
9. Trace structure/asset resale and stored-product sale from the same condition, spoilage, safety and grade truth; buyers must refuse or discount unsafe output.
10. Reconcile repair, cleanup, refuel, energy, product-sale, receivables, liabilities, insurance and NAV exactly once under retries/replay.
11. Attempt override, relabel, ownership transfer, donation, alternate buyer, insurance, salvage or collateral bypasses.
12. Classify each chain and overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical/economic results; report worst-case, chain-reaction and snowballing behavior explicitly.

## 5. All ten consequence gates

| Gate | Required proof for structures, fuel and energy |
|---|---|
| 1. Triggerable and reachable | Public structure/incident/fuel/power/Night paths reach every decay, storm, flood, leak, contamination, outage and repair-delay case. |
| 2. Immediate and stateful | First material effect changes persisted structure/asset condition, stored lots, fuel reserve/grade, power state, shelter/capacity or liability. |
| 3. Progressive and bounded | Decay, write-down, spoilage, reserve draw, outage and debt worsen under explicit clamps and integer settlement. |
| 4. Propagating | Real callers reach stored contents, livestock, covered machines, automation, water, energy, neighbors and shared capacity. |
| 5. Persistent | Condition, storm/flood stamps, spoilage, contamination, outage debt and damaged output survive documented boundaries. |
| 6. Observable and actionable | `STRUCTURE_STORM_DAMAGE`, incident alerts, `lowGeneratorReserveAlert`, `waterSystemStatus` and structure observations disclose cause, ids and deadline in time. |
| 7. Recoverable at real cost | Repair/rebuild, protection, cleanup, refuel and generator service are reachable, bounded and charged once without erasing history. |
| 8. Valued and refused correctly | Structure/asset and stored-product outlets consume the same condition, spoilage, safety and grade truth; no caller label or weaker outlet launders it. |
| 9. Settled and durable | Repairs, cleanup, energy, product sales, receivables, liabilities, insurance and NAV post once and survive replay/year rollover. |
| 10. Repeatable and economical | A second season terminates without harness faults; guard paths fail safely and support cost is separate from economic viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failures and delayed consequences

### Required upkeep matrix

- Inspect/repair each structure against `repairStructureToolEntries`; prove condition and `stormDamagePct` clear only at full condition, with parts/labour posted once.
- Storm/flood proof via `applyStructureWeatherDamage`, `protectAssetsFromFlood`, `applyFloodAssetExposure`; verify one event cannot charge the same asset twice.
- Verify shed cover for lay-up (`SHED_SQ_FT_PER_IMPLEMENT`, `layUpCoverActive`) and barn capacity (`FAILED_BARN_CAPACITY_LOSS_HEAD`, `HOUSING_SQ_FT_PER_HEAD`).
- Fuel: quote and deliver against `dieselQuoteCentsPerL`/`scheduleFuelDelivery`, honour 2,000 L capacity and `FUEL_TANK_RESERVE_L`, and verify grade via `fuelLotExitGate`/`stampMachineFuelQuality` refusal, cost posting and history preservation.
- Power: service generator and automation load (`installedAutomationLoadKw`, `generatorUsable`, `lowGeneratorReserveAlert`) as outage alternatives.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Fail roof/structure, bin, pump, generator or automation asset; verify paused work, downtime and safe gating. |
| Misuse | Overfill tank, run below reserve, ignore flood forecast, omit cover for lay-up, or overload shed/fence capacity. |
| Wrong configuration | Stale structure/asset link, forged condition, wrong fuel grade, wrong setpoint; verify rejection or priced consequence. |
| Contamination | Verify fuel spill/leak via incident playbook plus fuelTankLeakSettlement and contaminated fuel or spoiled bin contents with persistence, cleanup, refusal and idempotency; do not assert absence. |
| Fire | Verify the implemented fire path via `STRUCTURE_DAMAGE_EVENT_IDS`/incident system plus rollMachineFireIgnition/applyMachineFireDamage/settleMachineFireCleanup with refusal path, idempotent cleanup, cost posting and history preservation. |
| Spill | Verify fuel/chemical spill with containment (`incidentContainmentRate`), fuelTankLeakSettlement cost, water/soil spread, reporting and idempotency; fuel burn alone is not proof. |
| Structural | Break roof, beam, stall, bin wall, tank, fence line, culvert or greenhouse frame; verify condition loss and repair cost. |
| Safety | Test qualification, fatigue, PPE and repair/fire exposure; verify incidents, refusal and availability consequences. |

### Delayed degradation, spread and year boundary

Prove or refute: repeated storm exposure compounds condition loss; an unprotected bin spoils stored grain and triggers buyer downgrade; a fuel leak or contaminated load spreads to machines and workers; a grid outage stops automation, irrigation, cooling and milking; a failed shed exposes machines to cold/storm damage; a broken fence allows escape/predation. Worst-case chains must snowball across structures, contents and enterprises. At rollover verify no reset of condition, storm/flood stamps, spoilage, contamination, outage debt, fuel grade or damaged output.

## 7. Observation, recovery, valuation and anti-laundering

- Identify earliest storm/flood, spoilage, fuel-reserve/grade, incident, power-outage and structure observations; verify severity, ids, deadline and registered `enablingTool`.
- Compare `repair_structure`, `repair_infrastructure_asset`, `protectAssetsFromFlood` (sandbagging), incident response, refuel/delivery, generator service and replacement. Reconcile cash, parts, labour, downtime and bounded condition gain.
- Trace structure/asset resale → `auctionSettlement` → sale, and stored-product sale from the same condition/spoilage/safety truth. Test damaged, contaminated, leased, liened and in-use assets.
- Attempt to erase damage by repair to 100, rebuild, sale, ownership transfer, year rollover, caller-supplied price/condition, insurance payout or a second repair claim. None may mint value, double-charge or leave stale paired references.
- Attempt to launder spoiled grain, contaminated fuel or unsellable output through another buyer, donation, feed diversion, custom processing, insurance or collateral. Every outlet must consume the same gate or a documented lawful fallback.
- Verify duplicate incident/construct/repair completion and replay cannot double-post condition, cleanup, fuel, energy or NAV effects.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Leave structures exposed through storm/flood | Condition/write-down and protection comparison persist; no free reset. |
| N2 | Let a bin fail with grain inside | Spoilage reaches stored lots and buyer refusal/downgrade. |
| N3 | Run tank below reserve with wrong grade | Reserve/grade gate and contamination consequences reach real state. |
| N4 | Report grid outage with heavy automation load | Power gate stops dependent automation; generator/reserve comparison is materially better. |
| N5 | Ignore greenhouse climate fault | Disease/yield factor and shelter loss reach persisted crop state. |
| N6 | Carry condition, spoilage, contamination and outage debt across rollover | No silent reset or weaker-outlet laundering. |
| N7 | Repair/rebuild, then resell or pledge an asset | Sale/collateral reflects remaining history without NAV compounding. |
| N8 | Route spoiled/unsafe output to donation, feed or another buyer | Same quality/safety gate applies; no weaker-outlet laundering or cash mint. |
| N9 | Leak the fuel tank and fault greenhouse climate under load-shedding | fuelTankLeakLitres/applyFuelTankLeakReserve refusal, tankLeakLossLitres settlement, GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS and POWER_LOAD_SHEDDING_MODE post once with history. |
| P1 | Protect and repair structures before storm | Lower write-down and valid service for real paid upkeep. |
| P2 | Legal spill cleanup and prompt repair | Bounded paid recovery without duplicate charge or erased history. |
| P3 | Maintain fuel, generator and climate equipment | Lower outage/cascade risk and a valid next-season return. |

Every finding must add its own positive/negative pair with exact calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Primary scope is the named structures, protected cultivation and energy/power assets; crops, livestock, finance and weather are coupling paths only.
- Do not invent structure ids, weather damage, spill, contamination, insurance or buyer behavior. Dynamic ids come from persisted state.
- Distinguish structure id, `infrastructureAssetId`, stored-lot id, sensor/automation id and energy-site id.
- Do not count advisory helpers/notices/capabilities as live without callers or use old plans/prior audits as proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/equipment/12-farm-structures-fuel-and-energy/`:

- `README.md` with scope, run identity, evidence classes, verdict, separate technical/economic results and caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`.
- `causal-chain-matrix.md` with exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` with Critical/High/Medium/Low findings, exact file/symbol fixes and positive/negative regressions.
- `verification.md` with source-derived checks, authorized probes if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows.
