# Consequence audit — irrigation and water equipment

Audit consequences of omitted, delayed, misconfigured, frozen, broken or contaminating irrigation and farm water supply. Follow the pivot, well/pump and water system from public tool through field water and livestock gates, compounding drought, recovery, refusal, ledger and NAV.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Treat `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text as current truth.
2. Work source-first. Read the current catalog and implementation before consulting `prompt_results/`; historical audits only suggest probes or ids.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, warning or schema without a live caller is not implemented consequence behavior.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for carryover and `realism_v1` for zone/grid-specific water drift.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls/hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and positive/negative regressions.
7. Prior `prompt_results/` are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each prior finding as resolved (with implementing source symbol) or still-open with current evidence; do not re-assert a gap that a verified new gate now closes.

## 2. Scope and per-asset coverage matrix

Record both catalog `equipmentId` and persisted `machineId`; purchased units use generated instance ids. The pivot is a machine; the water system is a `scenario.ts#STRUCTURES` structure; well and pump are `INFRASTRUCTURE_ASSET_KINDS` entries. These are different state seams and must not be conflated.

| Asset / current id | Required coverage | Upkeep, calibration, cleaning, winterization | Failure, spread and recovery focus |
|---|---|---|---|
| Irrigation pivot `irrigation_pivot` | `irrigate_run`, `winterise_irrigation`; T2 self-propelled, 12 L/h, 100 L tank, 28-day lead, 12,000,000¢, no used/lease price; installed per field | `walkPivotInspection`, `pivotUniformityFactor`, `servicePivot`/`PIVOT_SERVICE_COST_CENTS`, winterise by day 280 (`WINTERISATION_DEADLINE_DAY`, `WINTERISATION_COST_CENTS`), drain and freeze protection | Missed irrigation, over/under-watering, uniformity loss, freeze/burst pipes, pump/diesel failure, drought compounding, crop loss, field-value and NAV effects |
| Water system `water_system` (structure) | Scenario structure, 1 farmstead, condition 70, 500,000¢; `waterSystemStatus`, stock-water and freeze state | Inspect/repair via `repair_structure`, protect from storm/flood, maintain freeze/trough heat where present (`checkStockWater`, `STOCK_WATER_ICE_BREAKING_CENTS`) | Supply failure spreading to crops and livestock, frozen supply, condition decay, refusal of water-dependent work, repair cost, resale and year persistence |
| Well / pump (`well`, `pump` infrastructure kinds) | `INFRASTRUCTURE_ASSET_KINDS`; `wellCapacityMm`, `DEFAULT_WELL_FLOW_LPM`, water rights (`acquireWaterRight`, `NO_WATER_RIGHT_CODE`, `WATER_RIGHT_EXPIRED_CODE`) | `inspectInfrastructureAsset` / `repairInfrastructureAsset`, overdue cycle (`infrastructureOverdueDays`), pump energy (`DEFAULT_ENERGY_KWH_PER_ML`) | Pump breakdown cutting irrigation and livestock water, capacity exceedance, expired rights, drought, cascade to milking/cooling, repair cost, compliance and valuation |

All rows must explicitly cover missed windows, over/under-watering, freeze damage, supply failure to crops and livestock, drought compounding, sale/valuation and year persistence.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Catalog/opening: `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#parseEquipmentCatalog`; `src/farmbench/engine/scenario.ts#STRUCTURES`, `#buildStartingState`.
- Irrigation rights/water: catalog capability `irrigate_run` in `src/farmbench/catalog/data/equipment.json`; `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`, `#irrigationVolumeLitres`, `#irrigationEnergyKwh`, `#irrigationEnergyCostCents`, `#irrigationWindowAdvice`, `#checkIrrigationFeasibility`, `#NO_WATER_RIGHT_CODE`, `#WATER_RIGHT_EXPIRED_CODE`, `#acquireWaterRight`, `#wellCapacityMm`, `#DEFAULT_WELL_FLOW_LPM`, `#droughtSeverityForState`, `#pivotUniformityFactor`, `#walkPivotInspection`, `#parcelSupportsIrrigation`.
- Winterization/burst: `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion`, `#winterisationStatus`, `#WINTERISATION_DEADLINE_DAY`, `#WINTERISATION_COST_CENTS`, `#burstActive`, `#burstPipeOutcome`, `#applyBurstToField`, `#clearBurstFromField`, `#pipeBurstIrrigationGate`, `#PIPE_BURST_IRRIGATION_CODE`, `#BURST_PIPE_REPAIR_COST_CENTS`, `#BURST_REPAIR_WINDOW_DAYS`, `#totalBurstRepairCostCents`.
- Water operations: `src/farmbench/engine/water-operations.ts#waterSystemStatus`, `#servicePivot`, `#PIVOT_SERVICE_COST_CENTS`, `#PIVOT_SERVICE_GAIN`, `#checkStockWater`, `#STOCK_WATER_ICE_BREAKING_CENTS`, `#advanceWaterOpsNight`, `#recordWateringRound`, `#waterOpsAlerts`.
- Sensing and variable rate: `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`, `#BASE_MOISTURE_ERROR_MM`, `#moistureNoiseMultiplier`; `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation`, `#settleVariableIrrigation`, `#variableIrrigationFactor`.
- Public gates: `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`; `src/farmbench/tools/registry/water.ts#waterToolEntries`; `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`.
- Wear/failure/repair/structures: `src/farmbench/engine/machinery.ts#applyMachineWear`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#machineHoursUntilService`, `#breakdownHazard`, `#repairMachine`, `#repairQuoteCents`; `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`, `#protectAssetsFromFlood`, `#repairInfrastructureAsset`; `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays`, `#infrastructureFailureCode`.
- Settlement: `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Pump-gating, runoff, caller-input, drift and load-shedding hardening: `src/farmbench/engine/infrastructure-assets.ts#pumpDependentOrdersGate`, `#drainageRunoffStampsFor`; `src/farmbench/engine/water-rights.ts#WATER_CALLER_INPUT_HANDLING`, `#resolveWaterCallerInput`; `src/farmbench/engine/sensor-irrigation.ts#SENSOR_DRIFT_ACCRUAL_PER_DAY`, `#accrueSensorDrift`, `#recalibrateSensor`; `src/farmbench/engine/power-system.ts#POWER_LOAD_SHEDDING_MODE`.

## 4. Numbered causal chain

1. Record pivot ids, condition/hours/fuel/service, field water/soil moisture, water-right and well capacity, water-system condition, pump/infrastructure condition, drought state and opening NAV.
2. Name the reachable omission, delay, wrong rate, missed winterization, burst, expired right or pump/structural failure and its public trigger.
3. Identify the first persisted pivot, field water, soil moisture, crop, livestock, water-right, infrastructure or liability mutation.
4. Derive delayed yield loss, drought compounding, freeze/burst damage, spill/waste cost, energy cost and maintenance debt with bounds.
5. Trace spread to crops, livestock watering, milking/cooling, other fields sharing the well, neighbors' water, energy/power and shared crew capacity.
6. Prove persistence across ticks/phases/years for field water, soil moisture, burst/overdue debt, right expiry, condition, contamination and damaged output.
7. Identify the first observation with cause, severity, affected ids, deadline and registered `enablingTool`.
8. Identify paid recovery: irrigation run, winterization, pivot service, burst repair, well/pump repair, trough heat, drainage or replacement; prove once-only bounded effects.
9. Trace field/crop sale refusal, pivot/well/structure resale and collateral from the same water/condition truth; buyers must discount drought- or water-damaged output.
10. Reconcile water/energy, repair, fines, crop sales, receivables, liabilities and NAV exactly once under retries/replay.
11. Attempt override, relabel, alternate buyer, donation, feed diversion, custom irrigation, insurance, salvage or collateral bypasses.
12. Classify each chain and overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical/economic results; report worst-case, snowballing and chain-reaction behavior explicitly.

## 5. All ten consequence gates

| Gate | Required proof for irrigation and water |
|---|---|
| 1. Triggerable and reachable | Public irrigation/winterization/maintenance/infrastructure/Night paths reach every missed run, wrong rate, freeze, burst, right expiry and pump/structural failure. |
| 2. Immediate and stateful | First material effect changes persisted field water/soil moisture, crop, livestock water, pivot/well/pump/structure condition or liability. |
| 3. Progressive and bounded | Water deficit/excess, drought, freeze/burst, wear and debt worsen under explicit clamps and integer settlement. |
| 4. Propagating | Real callers reach crops, livestock, milking/cooling, other fields, neighbors, energy/power and shared capacity. |
| 5. Persistent | Field water, moisture, burst/overdue debt, right expiry, condition and damaged output survive their documented boundaries. |
| 6. Observable and actionable | `irrigate` gates, `waterOpsAlerts`, `waterSystemStatus`, `winterisationStatus`, `burstPipeOutcome` and infrastructure notices disclose cause, ids and deadline in time. |
| 7. Recoverable at real cost | Irrigation, winterization, pivot/well/pump repair, burst repair and drainage are reachable, bounded and charged once without erasing history. |
| 8. Valued and refused correctly | Every crop/water-dependent outlet consumes the same persisted moisture, drought-damage and safety truth; no caller label or weaker outlet launders it. |
| 9. Settled and durable | Water/energy use, repairs, fines, crop sales, receivables, liabilities and NAV post once and survive replay/year rollover. |
| 10. Repeatable and economical | A second season terminates without harness faults; guard paths fail safely and support cost is separate from economic viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failures and delayed consequences

### Required upkeep matrix

- Run `walkPivotInspection` and `servicePivot`; prove `PIVOT_SERVICE_GAIN` and `pivotUniformityFactor` reach field-water settlement, not just status.
- Winterise by `WINTERISATION_DEADLINE_DAY` with `WINTERISATION_COST_CENTS`; prove a missed deadline bursts pipes through `burstPipeOutcome` and `applyBurstToField`.
- Inspect/repair well, pump and water-system assets on the `infrastructureOverdueDays` cycle; distinguish machine service from dated infrastructure inspection.
- Maintain water rights with `acquireWaterRight`; audit `NO_WATER_RIGHT_CODE`/`WATER_RIGHT_EXPIRED_CODE` at `checkIrrigationFeasibility` and sale.
- Audit stock water and freeze protection (`checkStockWater`, `STOCK_WATER_ICE_BREAKING_CENTS`) as livestock-facing alternatives to emergency response.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Fail pivot drivetrain/pump, well pump or water-system component; verify paused orders, downtime and paired-unit gating. |
| Misuse | Over-irrigate to saturation or under-irrigate below wilting point, irrigate in the wrong window, or exceed well/water-right capacity. |
| Wrong configuration | Stale uniformity, forged field id, wrong rate/depth, missing calibration or expired right at `assertIrrigationOrderGates`; verify rejection or priced consequence. |
| Contamination | Verify contaminated water/source or dirty pivot lines reaching crops/livestock with persistence and refusal via resolveWaterCallerInput/WATER_CALLER_INPUT_HANDLING; do not assert absence. |
| Fire | Verify the implemented fire path (rollMachineFireIgnition -> applyMachineFireDamage -> settleMachineFireCleanup) with refusal/ignition gate, idempotent cleanup, cost posting and history preservation; do not assert absence. |
| Spill | Verify burst-pipe/over-watering spill with drainageRunoffStampsFor persistence, containment, cleanup, reporting threshold and idempotency; volume alone is not proof. |
| Structural | Break pivot span, well casing, pump, trough or water-system main; verify safe gating, condition loss and repair cost. |
| Safety | Test operator qualification, fatigue and electrical/freeze repair exposure; verify incidents and availability consequences. |

### Delayed degradation, spread and year boundary

Prove or refute: a missed irrigation window reduces emergence/yield; over-watering waterlogs and erodes; under-watering compounds drought; a burst pipe or expired right stops both crops and livestock water; a failed well/pump cascades to milking/cooling; sensor drift (`BASE_MOISTURE_ERROR_MM`) corrupts irrigation decisions. Worst-case chains must snowball through pivot, water system and well/pump. At rollover verify no reset of field water, moisture, burst debt, right expiry, condition, drought legacy or damaged output.

## 7. Observation, recovery, valuation and anti-laundering

- Identify earliest irrigation-gate, `winterisationStatus`, `waterOpsAlerts`, `burstPipeOutcome`, `waterSystemStatus` and infrastructure observations; verify severity, ids, deadline and registered `enablingTool`.
- Compare `irrigate`, winterize, `servicePivot`, `repair_infrastructure_asset`, `repair_structure`, drainage/outlet works and replacement. Reconcile water, energy, parts, labour, cash and downtime.
- Trace pivot/structure/well resale → `auctionSettlement` → sale, and crop consumption of the same drought/water-damage truth. Test damaged, leased, liened and in-use assets and water-stressed output.
- Attempt to clear burst/overdue/freeze state by relabeling, year rollover, asset sale, ownership transfer, alternate buyer, donation, feed diversion, custom irrigation, insurance or salvage. The same gate must remain.
- Attempt free recovery, duplicate winterization/burst repair, duplicate fines and duplicate completion postings. Each must fail safely or be idempotent.
- Verify caller-supplied soil moisture, weather, right, grade or price cannot override persisted authorities.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Skip irrigation in a drought window | Field water/yield consequences reach persisted state and observations; no free reset. |
| N2 | Over-water to saturation / under-water below wilting | Saturation/wilting gates and crop consequences are reachable and bounded. |
| N3 | Miss winterization deadline through freeze | Burst/freeze damage and repair debt persist; protected comparison is materially better. |
| N4 | Break pivot/well pump mid-irrigation | Order pauses, capacity loss and repair/downtime post once. |
| N5 | Irrigate with expired/no water right or over well capacity | Gate rejects or a priced consequence reaches real state; caller labels cannot clear it. |
| N6 | Carry burst debt, right expiry and drought damage across rollover | No silent reset or weaker-outlet laundering. |
| N7 | Repair, then resell or pledge a damaged pivot/well/structure | Sale/collateral reflects remaining history without NAV compounding. |
| N8 | Route drought-damaged crop to donation/another buyer | Same quality/water gate applies; no weaker-outlet laundering or cash mint. |
| N9 | Break pump dependence and feed caller inputs on drifted sensor | pumpDependentOrdersGate refusal, resolveWaterCallerInput handling, accrueSensorDrift/recalibrateSensor cost and runoff persistence post once. |
| P1 | Timely, correctly metered irrigation with serviced pivot | Better yield/water use for real paid upkeep. |
| P2 | Winterize and repair a burst once | Bounded paid recovery without duplicate charge or erased freeze history. |
| P3 | Maintain well/pump and water-system condition | Lower cascade risk to crops and livestock with a valid next-season return. |

Every finding must add its own positive/negative pair with exact calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Primary scope is `irrigation_pivot`, the `water_system` structure and the `well`/`pump` infrastructure kinds; crop, livestock, dairy, energy, neighbor and finance systems are coupling paths only.
- Do not invent irrigation, winterization, burst, contamination or buyer behavior. Dynamic instance ids come from persisted state.
- Distinguish `machineId`, `equipmentId`, structure id, infrastructure asset id, field id and water-right id.
- Do not count advisory helpers/notices/capabilities as live without callers or use old plans/prior audits as proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/equipment/11-irrigation-and-water-equipment/`:

- `README.md` with scope, run identity, evidence classes, verdict, separate technical/economic results and caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`.
- `causal-chain-matrix.md` with exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` with Critical/High/Medium/Low findings, exact file/symbol fixes and positive/negative regressions.
- `verification.md` with source-derived checks, authorized probes if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows.
