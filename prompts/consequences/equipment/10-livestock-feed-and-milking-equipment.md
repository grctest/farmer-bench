# Consequence audit — livestock feed and milking equipment

Audit consequences of neglected, delayed, misconfigured, contaminated, broken or unsafely operated TMR mixing, milking parlor and bulk milk tank assets. Start with current source and catalog truth, not historical findings or plan-prompt prose.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Treat `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map. Do not use `plans/`, `deferred/` or old audit text to establish current status.
2. Work source-first. Read the current equipment catalog, ration, dairy and herd-health implementation before consulting `prompt_results/`. Prior reports are historical leads only and cannot prove current reachability or behavior.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for carryover and `realism_v1` only where its extra seams matter.
5. Runtime behavior is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, the full check chain or live providers.
6. For each finding record: exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, proposed fix, and paired positive/negative regression scenarios.
7. Prior `prompt_results/` are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each prior finding as resolved (with implementing source symbol) or still-open with current evidence; do not re-assert a gap that a verified new gate now closes.

## 2. Scope and per-asset coverage matrix

Catalog ids are equipment ids. Opening `MachineState.machineId` and `equipmentId` both equal these ids; purchased units receive a generated `machineId`, so always record both values. The three assets have `construct` capability and are absent from `starting_fleet`, so they must be acquired through public purchase before their consequence chains can run. The opening herd `H-001` is `layer`; a dairy herd (`dairy_cow`) and milking workflow must be established through the documented dairy chain in `lat.md/livestock.md#Dairy and processing` (`buy_livestock`, `buy_machine` for parlor and bulk tank, `mix_tmr`, then the Night dairy tick). Verify the public chain, refusal path, cost posting and history preservation rather than asserting no public path exists.

| Asset / current id | Required coverage | Upkeep, calibration, cleaning, winterization | Failure, spread and recovery focus |
|---|---|---|---|
| TMR mixer `tmr_mixer` | `construct` specialist T1, tractor mount, 75 hp required, 5 L/h, 7-day lead, 3,500,000¢ / 1,800,000¢ / 78,000¢ | Engine-hour service; mix/bunk calibration and `rationSwitchPenalty`; clean augers/tub and segregate feed; winter diesel and covered lay-up | Wrong ration or contaminated feed, mixing breakdown, feed spoilage, herd-wide intake/health loss, refusals, repair/downtime, resale |
| Milking parlor `milking_parlor` | `construct` specialist T1, self-propelled, 6 stalls, 28-day lead, 9,000,000¢ / 4,500,000¢ / 200,000¢ | Milking routine and hygiene; unit service and `checkMachineConfigure`; clean teat/line/milking contact surfaces; freeze protection | Missed milking, poor hygiene, mastitis/SCC climb, parlor breakdown, herd-wide health spread, processor refusal, repair/resale |
| Bulk milk tank `bulk_tank` | `construct` specialist T1, self-propelled, 2000 L, 14-day lead, 2,200,000¢ / 1,100,000¢ / 50,000¢ | Thermostat/cooler service and `servicedCoolerCapacityCPerTick`; clean-in-place; verify `tankCoolingOk` nightly; protect from freeze and flood | Cooling failure, temperature rise, spoiled milk, tank dump, processor rejection, contamination persistence, repair/resale |

Do not mark any row complete until all three assets have an explicit verdict for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement. The ration, milking and cooling consequences are engine procedures (`livestock-ration.ts`, `dairy-operations.ts`, `herd-health-programme.ts`), not machine wear alone; trace both seams.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Catalog and opening state: `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#parseEquipmentCatalog`; `src/farmbench/engine/scenario.ts#STRUCTURES`, `#buildStartingState` (opening `H-001` layer herd).
- Ration and feed hazard: `src/farmbench/engine/livestock-ration.ts#TMR_COMPONENTS`, `#RATION_PRODUCTS`, `#SPECIES_RATIONS`, `#evaluateRation`, `#herdRationStatus`, `#FEED_HAZARD_CODES`, `#feedHazardFromCatalog`, `#assessFeedHazard`, `#rationSwitchPenalty`, `#sortingWastePct`, `#assessBunkSpace`; `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES`, `#applyRoutineProcedure`, `#stockOperatorQualified`, `#husbandryProcedureScore`.
- Milking and tank: `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`, `#missedMilkingFactor`, `#milkAndBlock`, `#deriveMilkComponents`, `#milkGrade`, `#MILK_SCC_THRESHOLDS`, `#mastitisSccUplift`, `#milkSccDiscountFactor`, `#milkSettlementMultiplier`, `#milkSettlementValueCents`, `#milkSpoilageShare`, `#dairyTankTick`, `#nextTankTempC`, `#headWeightedTankTempC`, `#tankCoolingOk`, `#BULK_TANK_CAPACITY_L`, `#TANK_TEMP_SAFE_MAX_C`, `#bulkTankCoolerCapacityCPerTick`, `#servicedCoolerCapacityCPerTick`, `#coolerForHerd`, `#bulkTankServiceable`, `#tankDumpNotice`, `#tankDumpShare`, `#dumpedMilkLossCents`, `#bulkTankObservation`.
- Herd health and work: `src/farmbench/engine/herd-health-programme.ts#HEALTH_TASKS`, `#scheduleHealthProgramme`, `#dueHealthTasks`, `#recordHealthTaskOutcome`, `#herdHealthAlerts`; `src/farmbench/engine/herd-work.ts#HERD_WORK_KINDS`, `#advanceHerdWorkNight`, `#herdWorkCompletionGate`, `#herdWorkAlerts`.
- Wear, failure and repair: `src/farmbench/engine/machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard`, `#machineGrounded`, `#GROUNDED_CONDITION`, `#machineWorkRateFactor`, `#machineFuelBurnL`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`, `#repairMachine`, `#repairQuoteCents`, `#repairDowntimeDays`, `#checkMachineConfigure`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#runScheduledMaintenance`, `#applyMachineLayUp`, `#applyCalibrationConsequences`; `src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob`.
- Valuation and settlement: `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#auctionSettlement`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Dairy chain, incident, fire and spill hardening: `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`, `#dairyTankTick`, `#milkGrade`, `#shouldDryOff`; `src/farmbench/engine/grazing.ts#consumeHerdIncidentTick`; `src/farmbench/engine/species-husbandry.ts#fishSpillContainmentQuote`; `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition`, `#settleMachineSpills`; `src/farmbench/engine/machinery.ts#recordMachineSpill`, `#cleanMachineSpill`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record asset ids, purchase/lead state, condition, engine hours, service, fuel, configuration stamps, herd ids/head/health/SCC, ration policy, tank temperature/capacity, milk inventory and opening NAV.
2. **Trigger** — name the reachable omission, delay, wrong ration, unclean changeover, missed milking, weather exposure or breakdown and the public tool/action that can reach it.
3. **Immediate effect** — identify the first persisted machine, ration, herd health, milk quality, tank temperature, inventory, safety or liability mutation.
4. **Delayed degradation** — derive intake loss, SCC/mastitis climb, spoilage share, temperature rise, wear, breakdown hazard and missed milking windows with bounds and integer settlement.
5. **Spread** — trace the real coupling to the whole herd, other rations/lots, shared milking/crew capacity, water, bedding, processor standing and neighbors where a path exists.
6. **Persistence** — prove what survives the next tick, phase and crop-year rollover, including health, SCC, contamination, spoilage, wear, service debt and damaged output.
7. **Observation** — identify the first status/alert that discloses cause, severity, affected ids, deadline and enabling recovery before irreversible loss.
8. **Recovery** — identify the reachable paid action, parts/labour/downtime, bounded condition/quality gain and residual damage; prove retries cannot double-charge or double-heal.
9. **Value and refusal** — trace milk grade, SCC discount, spoiled/dumped milk, machine resale/collateral and any insurance gate from the same persisted truth; a buyer must refuse or discount unsafe output.
10. **Settlement** — reconcile milk/feed inventory removal, cash, receivables, liabilities and NAV exactly once across duplicate completion hooks and replay.
11. **Bypass attempts** — try relabeling, alternate processor, donation, feed diversion, custom slaughter, insurance, salvage or collateral as alternate exits for refused milk or damaged assets.
12. **Verdict** — classify each chain and the overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results; report worst-case and snowballing behavior explicitly.

## 5. All ten consequence gates

| Gate | Required proof for this asset group |
|---|---|
| 1. Triggerable and reachable | Public purchase/work-order/milking/ration/maintenance/Night paths reach every omission, delay, contamination, missed milking, cooling failure and breakdown for all three assets; helpers alone do not count. |
| 2. Immediate and stateful | The first material effect changes persisted machine condition/fuel/out-of-service, herd health/SCC, ration, tank temperature, milk grade/quantity, inventory or liability. |
| 3. Progressive and bounded | Health/SCC, spoilage, temperature, wear, breakdown hazard and debt worsen with elapsed time under explicit clamps and integer settlement; no instant reset. |
| 4. Propagating | Real callers reach the whole herd, other rations/lots, shared milking/crew capacity, water, processors and liabilities. |
| 5. Persistent | Health, SCC, contamination, spoilage, temperature history, wear, hours and service debt survive documented ticks/phases/years. |
| 6. Observable and actionable | `get_machinery_status`, `get_upkeep`, `bulkTankObservation`, `herdHealthAlerts`, `herdWorkAlerts` or equivalents disclose cause, severity, ids, deadline and enabling tool in time. |
| 7. Recoverable at real cost | Service, calibration, cleanout, vet/health work, cooling repair, dumped-milk disposal and replacement are reachable, bounded and charged once without erasing history. |
| 8. Valued and refused correctly | Milk grade/SCC/spoilage and machine resale/auction/collateral consume the same persisted truth; no caller label or weaker outlet launders refused milk or damaged assets. |
| 9. Settled and durable | Feed/milk removal, repair, dump, receivables, liabilities and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A second lactation/season reaches a terminal state without harness faults; guard paths fail safely and support cost is separate from economic viability. |

For each gate record the public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failure and delayed-consequence coverage

### Required upkeep matrix

- Service each machine against `machineHoursUntilService`/`machineServiceOverdue`; distinguish machine service from dated infrastructure inspection.
- Calibrate/verify ration mixing and parlor configuration via `checkMachineConfigure` and `calibrateToolEntry`; prove stamps are read by ration/milk settlement and survive the correct ordinal, or report the seam as missing.
- Clean mixer tub/augers, parlor contact surfaces and tank CIP; verify the live cleanout/incident path (consumeHerdIncidentTick, remove_manure/clean_incident) with refusal, cost posting, idempotency and history preservation.
- Winterize diesel, `lay_up_machine`/`draw_machine_from_layup`, `applyMachineLayUp`, covered shed capacity and `coldStartFailureRisk`/`machineColdExposureLossPct` exposure rules.
- Audit scheduled health work (`HEALTH_TASKS`, `dueHealthTasks`) and routine husbandry as alternatives to emergency treatment.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Force condition/hour/neglect/cold-start hazards; verify each asset can stop milking/feeding and that `outOfService`/`readyTick` prevent rebinding. |
| Misuse | Wrong or abruptly switched ration, missed milking, overstocked parlor, unqualified operator; trace intake, SCC, spoilage and liability. |
| Wrong configuration | Missing/stale configuration stamp, wrong cooler capacity, forged herd id, or switch during an active milking; verify rejection or priced consequence. |
| Contamination | Feed hazard from `FEED_HAZARD_CODES`, unclean changeover, dirty water or tank contamination; trace persistence and refusal rather than caller relabeling. |
| Fire | Verify the implemented fire path (rollMachineFireIgnition -> applyMachineFireDamage -> settleMachineFireCleanup): refusal/ignition gate, idempotent cleanup, cost posting and history preservation; do not assert absence. |
| Spill | Verify the implemented spill seam (recordMachineSpill -> cleanMachineSpill -> settleMachineSpills) plus fishSpillContainmentQuote and remove_manure/clean_incident handling: containment quote, cleanup cost, idempotency and history. |
| Structural | Break auger, vacuum pump, stall or compressor/tank component; verify condition loss, downtime and safe work-order gating. |
| Safety | Test operator qualification, fatigue, hygiene and repair exposure; verify incident/liability and availability consequences. |

### Delayed degradation and spread

Prove or refute: a wrong or contaminated TMR lowers intake across the herd; a missed milking raises SCC and mastitis pressure herd-wide; a cooling lapse raises tank temperature and spoilage share until `tankDumpNotice` dumps the load; one broken asset consumes shared crew/milking capacity and misses windows; contamination reaches stored milk, calves and water. Worst-case chains must snowball through all three assets rather than silently localize.

### Year-boundary checks

At day 365/year rollover, verify no silent reset of condition, engine hours, service debt, herd health, SCC, contamination, spoilage, temperature history, feed hazard, withdrawal or damaged output. Verify lay-up is year-scoped and does not create a phantom next-season slot.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for dry fuel, overdue service, bad ration, missed milking, rising SCC/tank temperature, grounded machine and unsafe milk. Record `enablingTool` and whether it resolves.
- Compare `schedule_maintenance`, `calibrate_equipment`, `repair_machine`, `manage_shop`, health-work actions, lay-up and replacement. Reconcile cash, parts, labour, downtime and bounded condition/quality gain.
- Trace milk `milkGrade` → `milkSccDiscountFactor`/`milkSettlementMultiplier` → sale/refusal, and machine resale → `auctionSettlement` → `sell_machine`. Test damaged, contaminated, leased, liened and in-use assets and held/unsafe milk.
- Attempt to erase damage by repair to 100, asset sale, ownership transfer, herd replacement, year rollover, caller-supplied price/condition/grade, or a second repair claim. None may mint value, double-charge or leave stale paired references.
- Attempt to launder refused milk through another processor, donation, feed diversion, custom slaughter, insurance or collateral. Every outlet must consume the same persisted gate or a documented lawful fallback.
- Verify duplicate scheduler completion, reflection retry, shop completion and replay cannot double-post milk, health, feed, repair or NAV effects.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Omit service and feed a wrong/contaminated TMR | Intake/health/hazard consequences progress across the herd and remain observable; no free reset. |
| N2 | Miss milkings and skip hygiene | `missedMilkingFactor`/SCC/mastitis consequences reach persisted herd and milk state and are bounded. |
| N3 | Skip tank cooling service through a hot spell | Temperature rises, spoilage/dump gate reaches unsettled milk, and processor refusal consumes persisted truth. |
| N4 | Break mixer/parlor/tank mid-workflow | Work pauses, assets are gated, alert names recovery, downtime/parts/cash post once. |
| N5 | Use an unqualified operator or stale configuration | Gate rejects or a priced consequence reaches real state; caller labels cannot clear it. |
| N6 | Carry health, SCC, spoilage and debt across year rollover | No silent healing; next-season cost and refusal remain. |
| N7 | Repair, then resell or pledge a damaged asset | Sale/collateral uses post-repair condition and history without compounding NAV or bypassing liens. |
| N8 | Route dumped/refused milk to donation, feed or another buyer | Same spoilage/quality gate applies; no weaker-outlet laundering or cash mint. |
| N9 | Bootstrap dairy and trigger a herd incident with spill/fire | Public dairy chain disclosure, consumeHerdIncidentTick gating, containment quote and idempotent cleanup post once with history. |
| P1 | Correct ration, timely milking and serviced cooler | Better intake/grade and lower spoilage for a real paid upkeep cost. |
| P2 | Prompt paid repair/health work | Bounded recovery restores capacity once and preserves residual damage/history. |
| P3 | Winterize and lay up correctly | Lower cold/storm loss and a valid next-season return without phantom capacity. |

Every finding must add its own positive and negative regression pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Primary scope is `tmr_mixer`, `milking_parlor` and `bulk_tank`; ration, dairy, herd-health, milk-market and finance systems are coupling paths only.
- Do not invent ration, contamination, cooling, health or buyer behavior. Dynamic purchased `machineId` values come from persisted state.
- Distinguish `machineId`, `equipmentId`, herd id, lot id and milk grade/withdrawal stamps.
- Do not count advisory helpers/notices/capabilities as live without callers, or use old plans/prior audits as proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/equipment/10-livestock-feed-and-milking-equipment/`:

- `README.md` with scope, run identity, evidence classes, verdict, separate technical/economic results and caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`.
- `causal-chain-matrix.md` with exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` with Critical/High/Medium/Low findings, exact file/symbol fixes and positive/negative regressions.
- `verification.md` with source-derived checks, authorized probes if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows.
