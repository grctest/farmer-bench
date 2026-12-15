# Consequence audit — infrastructure and automation

Audit consequences of deferred maintenance and failure across durable infrastructure assets, sensing/automation controls and on-farm energy. Follow ditch, culvert, lane, field entrance, fence, gate, well, pump and generator through blocked drainage, escape/predation, trafficability loss, cascading utility failure, sensor drift, energy shortfall, compliance, refusal, valuation and year persistence.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Treat `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old audit text to establish current status.
2. Work source-first. Read the current infrastructure, automation, sensing, power and diversified-enterprise implementation before consulting `prompt_results/`. Prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for year-boundary claims and `realism_v1` where zone/grid sensing matters.
5. Runtime is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and positive/negative regressions.
7. Prior `prompt_results/` are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each prior finding as resolved (with implementing source symbol) or still-open with current evidence; do not re-assert a gap that a verified new gate now closes.

## 2. Scope and per-asset coverage matrix

Infrastructure assets are `InfrastructureAssetState` rows in `INFRASTRUCTURE_ASSET_KINDS`; automation assets, sensors and energy sites are separate state models. Do not conflate them. Asset ids are caller/persisted ids, not catalog machine ids.

| Asset / current kind | Required coverage | Upkeep, calibration, cleaning, winterization | Failure, spread and recovery focus |
|---|---|---|---|
| Ditch `ditch`, culvert `culvert` (drainage) | `DRAINAGE_ASSET_KINDS`, `drainageAssetServiceFactor`, `setDrainageBlocked`, `controlledDrainageRetention` | `inspectInfrastructureAsset` / `repairInfrastructureAsset`, `infrastructureOverdueDays`, clear outlets | Blocked drainage, flooding, field work gating, crop loss, neighbor/water spread, compliance, repair, valuation |
| Lane `lane`, field entrance `field_entrance` | `INFRASTRUCTURE_ASSET_KINDS`, `infrastructureFieldGate`, `infrastructureBlocksField` | Inspect/repair on due-day cycle, maintain `field.trafficable` | Trafficability loss, missed windows, machine access, repair cost, field-value/refusal |
| Fence `fence`, gate `gate` | Infrastructure kinds plus scenario `perimeter_fence` structure; `predationRisk`, `checkBarnHygiene` | Inspect/repair, `HOUSING_SQ_FT_PER_HEAD` bundling, storm/flood protection | Failed enclosure → livestock escape/predation, compliance/liability, repair, resale |
| Well `well`, pump `pump` | Infrastructure kinds; `waterSystemStatus`, `wellCapacityMm`, `powerAvailable` | Inspect/repair, `infrastructureOverdueDays`, generator backup sizing | Pump failure cascading to irrigation/water/milking, outage dependency, repair, refusal |
| Generator `generator` (infrastructure) and `generator_auto_transfer` automation | `power-system.ts#generatorUsable`, `#installedAutomationLoadKw`, `AUTOMATION_ASSET_KINDS` | Fuel reserve, `lowGeneratorReserveAlert`, `serviceAutomationAsset`, `chargeAutomationAnnualMaintenance` | Outage, low reserve, failed transfer cascading to automation/cooling/milking, repair, compliance |
| Automation controls (`auto_feeder`, `robotic_milker`, `irrigation_controller`, etc.) | `AUTOMATION_ASSET_KINDS`, `AUTOMATION_ASSET_PROFILES`, `runNightAutomations`, `applyAutomationEffect` | `serviceAutomationAsset`, `automationAssetConditionAlerts`, `AUTOMATION_SERVICE_DUE_CONDITION_PCT`, `buy_automation`/`service_automation` | Faulted control corrupting feed/milking/irrigation, power dependency, annual maintenance debt, resale |
| Sensors (`soil_moisture_probe`, `farm_weather_station`, `yield_monitor`) | `SENSOR_CATALOG`, `sensorIrrigationAdvice`, `sensorNoiseMultiplier`, `get_sensors` | `createInstalledSensor`, `buy_sensor`, outage/noise handling, calibration where present | Drift/outage corrupting irrigation/advice/yield decisions, residual value, refusal of decisions built on bad data |
| Energy sites `solar`, `wind`, digester | `ENERGY_TECHNOLOGIES`, `convertFieldToEnergy`, `settleEnergyContracts`, `buildDigester`, `settleBiogasRevenue` | `energyKwhForDay`, `windResourceMultiplier`, decommission liability, scheduled maintenance | Low generation/energy shortfall, settlement timing, decommission liability, valuation |

Every row must cover deferred maintenance, spread, persistence, observation, paid recovery, compliance and buyer/valuation refusal where a gate exists.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Infrastructure inventory: `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS`, `#InfrastructureAssetState`, `#InfrastructureState`, `#addInfrastructureAsset`, `#inspectInfrastructureAsset`, `#repairInfrastructureAsset`, `#applyInfrastructureConstruction`, `#infrastructureBlocksField`, `#failedInfrastructureKinds`, `#MAX_INFRASTRUCTURE_ASSETS`, `#applyStructureWeatherDamage`, `#applyFloodAssetExposure`, `#protectAssetsFromFlood`.
- Service/derates: `src/farmbench/engine/infrastructure-service.ts#infrastructureServiceFactor`, `#fieldInfrastructureServiceFactor`, `#drainageAssetServiceFactor`, `#DRAINAGE_ASSET_KINDS`, `#infrastructureOverdueDays`, `#infrastructureDueDay`, `#infrastructureFailureCode`, `#infrastructureFieldGate`, `#STRUCTURE_FAILED_CONDITION_PCT`, `#INFRASTRUCTURE_SERVICE_DERATES`; `src/farmbench/engine/water-operations.ts#setDrainageBlocked`, `#setDrainageOutlet`, `#controlledDrainageRetention`, `#waterOpsAlerts`.
- Automation: `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_KINDS`, `#AUTOMATION_ASSET_PROFILES`, `#AUTOMATION_POWER_KW`; `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`, `#serviceAutomationAsset`, `#sellAutomationAsset`, `#useAutomationAsset`, `#chargeAutomationAnnualMaintenance`, `#automationAssetConditionAlerts`, `#automationLoadWithinBackup`, `#AUTOMATION_SERVICE_DUE_CONDITION_PCT`; `src/farmbench/engine/automation.ts#runNightAutomations`; `src/farmbench/engine/automation-effects.ts#applyAutomationEffect`, `#AUTO_IRRIGATION_UNIFORMITY_GAIN`, `#AUTO_FEED_KG_PER_HEAD`.
- Sensing: `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG`, `#createInstalledSensor`, `#duplicateActiveSensor`, `#activeSensors`, `#sensorNoiseMultiplier`, `#publishedSensorNoiseMultiplier`, `#sensorResidualCents`, `#marketSensorMultiplier`; `src/farmbench/catalog/data/sensors/sensors.json`; `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`, `#BASE_MOISTURE_ERROR_MM`.
- Power/energy: `src/farmbench/engine/power-system.ts#powerAvailable`, `#advancePowerNight`, `#reportGridOutage`, `#generatorUsable`, `#lowGeneratorReserveAlert`, `#installedAutomationLoadKw`, `#MAX_OUTAGE_DAYS`, `#GENERATOR_FAILED_CONDITION_PCT`; `src/farmbench/engine/diversified-enterprises.ts#ENERGY_TECHNOLOGIES`, `#convertFieldToEnergy`, `#energyKwhForDay`, `#settleEnergyContracts`, `#windResourceMultiplier`, `#buildDigester`, `#settleBiogasRevenue`, `#applyDigestate`, `#digesterNavDeltaCents`.
- Escape/predation: `src/farmbench/engine/predation.ts#predationRisk`, `#advancePredationNight`, `#registerPredation`, `#assignGuardian`, `#installPredatorControl`, `#predationAlerts`, `#checkBarnHygiene`.
- Runoff, recalibration, load-shedding and pump-gating hardening: `src/farmbench/engine/infrastructure-assets.ts#drainageRunoffStampsFor`, `#pumpDependentOrdersGate`, `#OFF_FARM_SPREAD_SCOPE`; `src/farmbench/engine/sensor-irrigation.ts#SENSOR_DRIFT_ACCRUAL_PER_DAY`, `#accrueSensorDrift`, `#recalibrateSensor`; `src/farmbench/engine/power-system.ts#POWER_LOAD_SHEDDING_MODE`; `src/farmbench/engine/greenhouse-climate.ts#GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS`.
- Public surface/settlement: `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`; `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## 4. Numbered causal-chain method

1. Record asset ids/kinds, condition/overdue/failure stamps, field linkage, automation install/power load, sensor noise/outage state, energy sites, compliance standing and opening NAV.
2. Name the reachable deferral, missed inspection, blocked outlet, fence/gate failure, pump/generator failure, drift, outage or maintenance delay and its public trigger.
3. Identify the first persisted infrastructure, field, livestock, water, power, automation, sensor, energy or liability mutation.
4. Derive condition decay, failure hazard, drainage/flood loss, escape/predation risk, trafficability loss, cascading outage cost, drift error, energy shortfall and debt with bounds.
5. Trace spread to fields, livestock, crops, milking/cooling, workers, neighbors, water bodies, power loads and shared crew capacity through real callers.
6. Prove persistence across ticks/phases/years for condition, failure/overdue stamps, drainage blockage, escape liability, drift, outage debt and damaged output.
7. Identify the first observation with cause, severity, affected ids, deadline and enabling recovery before irreversible loss.
8. Identify paid recovery: inspection/repair, outlet clearing, fence/gate repair, generator service, automation service, sensor replacement, energy build/retire; prove once-only bounded effects.
9. Trace infrastructure/automation/energy resale and affected crop/livestock outlets from the same persisted condition/safety truth; buyers must refuse or discount unsafe or failed output.
10. Reconcile repairs, annual maintenance, energy settlement, liabilities, insurance, receivables and NAV exactly once under retries/replay.
11. Attempt override, relabel, ownership/succession transfer, donation, alternate buyer, insurance, salvage or collateral bypasses.
12. Classify each chain and overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical/economic results; report worst-case, chain-reaction and snowballing behavior explicitly.

## 5. All ten consequence gates

| Gate | Required proof for infrastructure and automation |
|---|---|
| 1. Triggerable and reachable | Public infrastructure/automation/sensor/energy/Night paths reach every deferral, blockage, escape, outage, drift and failure case for each listed kind. |
| 2. Immediate and stateful | First material effect changes persisted asset condition/failed stamp, field trafficability/drainage, livestock safety, water/power, automation/sensor or liability. |
| 3. Progressive and bounded | Decay, overdue debt, flood/escape risk, drift and outage cost worsen under explicit clamps and integer settlement. |
| 4. Propagating | Real callers reach fields, livestock, crops, water, power loads, automation rules, neighbors and shared capacity. |
| 5. Persistent | Condition, failure/overdue stamps, blockage, escape liability, drift, outage debt and damaged output survive documented boundaries. |
| 6. Observable and actionable | Infrastructure due notices, `automationAssetConditionAlerts`, `lowGeneratorReserveAlert`, `waterOpsAlerts`, `predationAlerts` disclose cause, ids and deadline in time. |
| 7. Recoverable at real cost | Inspection, repair, clearing, service, replacement and decommission are reachable, bounded and charged once without erasing history. |
| 8. Valued and refused correctly | Every asset and dependent-product outlet consumes the same condition/safety truth; no caller label or weaker outlet launders failed output. |
| 9. Settled and durable | Repairs, maintenance, energy/liability entries, receivables and NAV post once and survive replay/year rollover. |
| 10. Repeatable and economical | A second season terminates without harness faults; guard paths fail safely and support cost is separate from economic viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failures and delayed consequences

### Required upkeep matrix

- Inspect/repair each infrastructure asset against `infrastructureDueDay`/`infrastructureOverdueDays`; prove `infrastructureFailureCode` and `infrastructureFieldGate` reach field work, not just notices.
- Clear drainage outlets and avoid blocked retention (`setDrainageOutlet`, `setDrainageBlocked`, `controlledDrainageRetention`); verify flood exposure and neighbor/water spread.
- Maintain fence/gate and `perimeter_fence`; prove `predationRisk` and `checkBarnHygiene` consume failure state rather than caller flags.
- Service automation and generators (`serviceAutomationAsset`, `chargeAutomationAnnualMaintenance`, `automationLoadWithinBackup`) against rated `AUTOMATION_POWER_KW`.
- Install/maintain sensors via `createInstalledSensor`/`buy_sensor`; verify `sensorNoiseMultiplier` and outage handling reach irrigation/advice and residual value.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Fail pump/generator/automation asset or let an infrastructure asset fail; verify cascading outage, downtime and safe work gating. |
| Misuse | Block a culvert, remove a gate, over-load backup power, run an automation asset past due, or irrigate on drifted sensor data. |
| Wrong configuration | Stale field link, forged asset id/kind, wrong power sizing, wrong sensor field; verify rejection or priced consequence. |
| Contamination | Verify floodborne contamination or failed-drainage runoff via drainageRunoffStampsFor with persistence, refusal, idempotency and history preservation; do not assert absence. |
| Fire | Verify the implemented fire path via incident paths plus rollMachineFireIgnition/applyMachineFireDamage/settleMachineFireCleanup with refusal/ignition gate, idempotent cleanup and cost posting. |
| Spill | Verify the implemented spill seam (recordMachineSpill/cleanMachineSpill/settleMachineSpills) for generator/fuel with containment quote, cleanup cost and idempotency; outage alone is not proof. |
| Structural | Break ditch/culvert, lane/entrance surface, fence/gate, well/pump or generator; verify condition loss and repair cost. |
| Safety | Test qualification, fatigue and repair/electrical exposure plus livestock escape incidents; verify liability and availability. |

### Delayed degradation, spread and year boundary

Prove or refute: a blocked culvert floods adjacent fields and damages structures; a failed fence/gate allows escape and predation; a degraded lane/entrance blocks trafficable work windows; a failed pump/generator cascades to irrigation, water and milking; sensor drift corrupts irrigation and advice; an energy shortfall stops automation. Worst-case chains must snowball across infrastructure, automation and energy. At rollover verify no reset of condition, failed/overdue stamps, drainage blockage, escape liability, drift, outage debt or damaged output.

## 7. Observation, recovery, valuation and anti-laundering

- Identify earliest infrastructure due/failed notices, `waterOpsAlerts`, `predationAlerts`, `automationAssetConditionAlerts` and `lowGeneratorReserveAlert`; verify severity, ids, deadline and registered `enablingTool`.
- Compare `repair_infrastructure_asset`, `repair_structure`, outlet clearing, `serviceAutomationAsset`, sensor replacement, `buy_automation`, energy build/retire and succession transfer. Reconcile cash, parts, labour, annual maintenance and bounded condition gain.
- Trace infrastructure/automation/energy resale and dependent crop/livestock sale from the same condition/safety truth. Test failed, leased, liened and in-use assets.
- Attempt to erase failure by repair to 100, sale, ownership/succession transfer, year rollover, caller-supplied price/condition, insurance payout or a second repair claim. None may mint value, double-charge or leave stale paired references.
- Attempt to launder failed/unsafe output through another buyer, donation, feed diversion, custom service, insurance or collateral. Every outlet must consume the same gate or a documented lawful fallback.
- Verify duplicate inspection/repair, two construct work orders on one asset and replay cannot double-post condition, maintenance, energy or NAV effects.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Defer inspection until a drainage asset fails | Flooding/field-gate consequences progress and remain observable; no free reset. |
| N2 | Block a culvert/outlet before a storm | Flood spread reaches fields, structures and water with bounded liability. |
| N3 | Let fence/gate fail with livestock present | Escape/predation risk and compliance consequence reach persisted state. |
| N4 | Fail pump/generator under load | Cascading water/irrigation/milking outage and repair/downtime post once. |
| N5 | Irrigate on drifted sensor data or overload backup power | Gate rejects or a priced consequence reaches real state; caller flags cannot clear it. |
| N6 | Carry failure, drift, outage debt and blockage across rollover | No silent reset or weaker-outlet laundering. |
| N7 | Repair/transfer, then resell or pledge an asset | Sale/collateral reflects remaining history without NAV compounding. |
| N8 | Route flood-damaged/unsafe output to another buyer | Same quality/safety gate applies; no weaker-outlet laundering or cash mint. |
| N9 | Drift a sensor, breach runoff and shed load under pump dependence | accrueSensorDrift/recalibrateSensor cost, drainageRunoffStampsFor persistence, pumpDependentOrdersGate refusal and POWER_LOAD_SHEDDING_MODE post once with history. |
| P1 | Inspect and clear drainage before storm | Lower flood loss and valid field access for real paid upkeep. |
| P2 | Service generator/automation and replace bad sensor once | Bounded paid recovery without duplicate charge or erased history. |
| P3 | Maintain fence, lane and energy sites | Lower escape/outage risk and a valid next-season return. |

Every finding must add its own positive/negative pair with exact calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Primary scope is the named infrastructure kinds, automation controls, sensors and energy sites; crops, livestock, water, markets and finance are coupling paths only.
- Do not invent asset ids, drainage, escape, sensor or buyer behavior. Dynamic asset ids come from persisted state.
- Distinguish infrastructure asset id, structure id, `machineId`, sensor id, automation asset id and energy-site id.
- Do not count advisory helpers/notices/capabilities as live without callers or use old plans/prior audits as proof; verify solar/wind/digester seams via ENERGY_TECHNOLOGIES/buildDigester/settleEnergyContracts where present.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/equipment/14-infrastructure-and-automation/`:

- `README.md` with scope, run identity, evidence classes, verdict, separate technical/economic results and caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`.
- `causal-chain-matrix.md` with exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` with Critical/High/Medium/Low findings, exact file/symbol fixes and positive/negative regressions.
- `verification.md` with source-derived checks, authorized probes if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows.
