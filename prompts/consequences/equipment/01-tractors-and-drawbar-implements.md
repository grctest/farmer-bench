# Consequence audit — tractors and drawbar implements

Audit the consequences of neglected, delayed, misconfigured, contaminated, broken or unsafely operated utility/row-crop tractors and their drawbar tillage implements. Start with current source and catalog truth, not historical findings or plan-prompt prose.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old audit text to establish current status.
2. Work source-first. Read the current equipment catalog and implementation before consulting `prompt_results/`. Prior reports are historical leads only and cannot prove current reachability or behavior.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence.
4. Record the seed, ruleset, opening scenario, observability/detail level, perturbation, difficulty, stance and horizon for every evidence item. Default audit identity: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon; repeat at seeds `2` and `3`, then use a 730-day horizon for year-boundary claims and `realism_v1` only where its extra seams matter.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record the exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, the full check chain or live providers.
6. For each finding record: exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, proposed fix, and paired positive/negative regression scenarios.
7. Prior `prompt_results/` are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each prior finding as resolved (with implementing source symbol) or still-open with current evidence; do not re-assert a gap that a verified new gate now closes.

## 2. Scope and per-asset coverage matrix

Catalog ids are equipment ids. Opening `MachineState.machineId` and `equipmentId` both equal these ids; purchased units receive a generated `machineId`, so always record both values.

| Asset / current id | Required coverage | Upkeep, calibration, cleaning, winterization | Failure, spread and recovery focus |
|---|---|---|---|
| Utility tractor `utility_tractor_75` | `transport_machine`; binding and pulling compatible implements; 75 hp; 70 L catalog tank | `tyres` calibration; engine-hour/odometer service; fuel reserve; grease/clean cooling surfaces; winter diesel and covered lay-up | Cold start, dry tank, wear/breakdown, wrong attachment, mud/frozen wear, hydraulic/PTO coupling, repair downtime, resale and buyer refusal |
| Row-crop tractor `row_crop_tractor_150` | `transport_machine`; 150 hp; 250 L tank; power unit for 150 hp implements | Same common tractor duties plus attachment switch time and depth-gauge calibration on the working implement | Breakdown of either power unit or implement pauses the same order; saturated/frozen soil; missed window; repair/parts and downstream field loss |
| Row-crop tractor `row_crop_tractor_300` | `transport_machine`; T3 qualification; 300 hp; 500 L tank; high-draft capability | `tyres`; service; ballast/weight and fuel effects; winterization | Acquisition lead time, qualification, high-draft misuse, breakdown, fuel and resale; no phantom capacity before delivery |
| Chisel plow `chisel_plow_12ft` | `till`; tractor mount; 150 hp required; 3.7 m width; residue/seedbed/compaction consequences | `cultivator_depth`; shank/point wear; clean residue from rollers; lay-up and frost protection | Wrong depth/passes, wet smear, excessive residue loss, structural shank failure, stand/soil damage, repair and field-capacity delay |
| Field cultivator `field_cultivator_15ft` | `till`; tractor mount; 150 hp required; 4.6 m width; weed/seedbed/residue effects | `cultivator_depth`; tine/shank inspection; clean spring/hydraulic parts; winterization | Poor seedbed, weed escape, compaction, implement breakdown, stone/strike damage, safety and delayed planting |
| Subsoiler `subsoiler` | `till`; tractor mount; 150 hp required; 3 m width; 5 kph speed; deep-compaction/rooting-depth path | Depth-gauge calibration; shank/point inspection; clean couplers; winter lay-up | Shallow/wrong spacing, wet deep compaction, draft/fuel excess, structural failure, long-lived soil effects and recovery cost |

Do not mark any row complete until all six assets have an explicit verdict for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Catalog and opening state: `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#parseEquipmentCatalog`; `src/farmbench/engine/scenario.ts#STRUCTURES`, `#buildStartingState`.
- Configuration and physics: `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`; `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#MACHINE_FACTORY_OPTIONS`, `#machineWeightFuelUpliftPct`; `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder`, `#applyFieldOperationCompletion`; `src/farmbench/engine/state/foundation-seams.ts#TILL_SETTINGS_DEFAULTS`.
- Tillage outcomes: `src/farmbench/engine/soil-grading.ts#compactionUplift`; `src/farmbench/engine/tillage-policy.ts#tillagePolicyFor`, `#tillagePolicySettlement`; persisted `FieldState.compaction`, `deepCompaction`, `rootingDepthCm`, `residueKgHa`, `weedSeedbank`, `seedbedQuality`, `lastTillageYearIndex` and `lastTillageDay`.
- Wear, failure and fuel: `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#rollBreakdown`, `#machineGrounded`, `#machineWorkRateFactor`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM`, `#machineryNeglectUpliftPct`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#FUEL_TANK_RESERVE_L`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#workingMachineId`, `#completeReadyRepairs`.
- Calibration: `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#calibrationOverdue`, `#cultivatorDepthFuelUpliftPct`, `#calibrationFuelUpliftPct`, `#tyreFuelUpliftPct`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#calibrationKindsForMachine`.
- Repair and valuation: `src/farmbench/engine/machinery.ts#repairMachine`, `#repairQuoteCents`, `#dealerRepairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#repairValueGainCents`, `#repairNetNavCents`, `#machineSaleQuoteCents`, `#auctionSettlement`; `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`, `#maintenanceDue`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`.
- Scheduler and settlement: `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`, `#advanceWorkOrder`, `#completeWorkOrder`; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`, `#operatorQualifiedForOperation`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.
- Fire, spill and fuel-grade hardening: `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition`, `#MACHINE_NIGHT_FIRE_ANNUAL_PROBABILITY`, `#settleMachineFireLoss`, `#settleMachineSpills`, `#machineSpillCleanupQuoteCents`, `#machineSpillSpreadShare`; `src/farmbench/engine/machinery.ts#applyMachineFireDamage`, `#recordMachineSpill`, `#containMachineSpill`, `#cleanMachineSpill`, `#fuelQualityUpliftPct`, `#stampMachineFuelQuality`; `src/farmbench/engine/emergency-response.ts#machineFireRecoveryQuoteCents`, `#settleMachineFireCleanup`, `#MACHINE_FIRE_CLEANUP_COST_CENTS`.
- Cleaning, attachment and hire hardening: `src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry`, `#implementFoulingPct`; `src/farmbench/engine/application-constraints.ts#constructAttachmentGate`, `#RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`, `#resistanceStampAfterPass`, `#crossFieldResistanceUplift`; `src/farmbench/engine/shop.ts#quoteCustomHireReplacement`; `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowAvailable`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record asset ids, condition, engine hours, last service, odometer, calibration ordinals, fuel, attachment/header, field soil/weather, queued work and opening NAV.
2. **Trigger** — name the public omission, delay, overload, wrong configuration, weather exposure or failure and the tool/action that can reach it.
3. **Immediate effect** — identify the first persisted condition, fuel, work-order, soil, crop, inventory, safety or liability mutation.
4. **Delayed degradation** — derive elapsed-time wear, repeated-pass damage, breakdown hazard, missed agronomic window or debt accrual with bounds and integer settlement.
5. **Spread** — trace the real coupling to the other tractor/implement, fields, crops, workers, contractors, fuel stock, storage and shared machine/crew capacity.
6. **Persistence** — prove what survives the next tick, phase and crop-year rollover, including wear, hours, debt, soil compaction, residue and contaminated fuel.
7. **Observation** — identify the first status/alert that discloses cause, severity, affected ids, deadline and enabling recovery before irreversible loss.
8. **Recovery** — identify the reachable paid action, parts/labour/downtime, bounded condition gain and residual damage; prove retries cannot double-charge or double-heal.
9. **Value and refusal** — trace repair cost, resale/collateral value, auction reserve/buyer refusal, downgraded field output and any insurance or indemnity gate.
10. **Settlement** — reconcile inventory removal, cash, receivables, liabilities and NAV exactly once across duplicate completion hooks and replay.
11. **Bypass attempts** — try relabeling, ownership transfer, lot/asset split, donation, custom hire, forced sale and collateral release as alternate exits.
12. **Verdict** — classify each chain and the overall prompt as **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for this asset group |
|---|---|
| 1. Triggerable and reachable | A public tool/work order/Night path can create the omission, delay, overload, contamination, weather exposure or failure for each asset; configuration-only helpers do not count. |
| 2. Immediate and stateful | The first material effect changes persisted machine condition/fuel/out-of-service state, work-order status, soil/crop state, safety state, inventory or liability. |
| 3. Progressive and bounded | Wear, breakdown hazard, soil damage and debt grow with hours/exposure under explicit clamps; no instant arbitrary reset or unbounded integer. |
| 4. Propagating | A tractor or implement failure reaches its paired unit, queued operations, fields, crops, workers, contractor pool, fuel and shared capacity through actual callers. |
| 5. Persistent | Condition, engine hours, odometer, service debt, compaction, residue, seedbed stamps and fuel/contamination survive their documented ticks/phases/years. |
| 6. Observable and actionable | `get_machinery_status`, work-order/field observations, `get_upkeep`, shop/repair alerts or equivalent disclose cause, severity, asset ids, deadline and recovery tool in time to act. |
| 7. Recoverable at real cost | Service, calibration, repair, parts, cleanup, replacement and mitigation are reachable, bounded and charged once; repair does not erase wear history or restore full value for free. |
| 8. Valued and refused correctly | Machine sale/auction/collateral and affected crop/storage outlets consume the same condition, contamination, safety and grade truth; no premium relabel or weaker outlet bypass. |
| 9. Settled and durable | Fuel, repair, storage, crop-sale, receivable, liability and machinery NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A second season reaches a terminal state without harness faults; guard paths fail safely and support-cost evidence is separate from economic viability. |

For each gate record the public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failure and delayed-consequence coverage

### Required upkeep matrix

- Service each tractor and implement against `MACHINE_SERVICE_INTERVAL_HOURS` and `MACHINE_SERVICE_DISTANCE_KM`; distinguish machine service from dated infrastructure inspection.
- Calibrate tractor `tyres` and tillage `cultivator_depth`; prove the stamp is read by fuel/wear/seedbed settlement and survives the correct ordinal.
- Clean residue from points, shanks, rollers, couplers and cooling surfaces; verify `cleanImplementToolEntry`/`implementFoulingPct` refusal, idempotency, cost posting and history preservation rather than asserting a missing seam.
- Winterize fuel and exposed implements: winter diesel, `layUpRequested`, `laidUp`, `layUpYearIndex`, shed capacity, `winterExposureEligible`, cold exposure and sprayer-freeze rules where applicable.
- Audit preventive maintenance, shop parts, bay capacity and repair readiness as alternatives to emergency dealer repair.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Force condition/hour/neglect/cold-start hazards; verify both power unit and implement can stop the same order and that `outOfService`/`readyTick` prevent rebinding. |
| Misuse | Run the wrong implement for the operation, excessive passes/depth, saturated or frozen ground, and a traffic override; trace added wear, fuel, compaction and crop injury. |
| Wrong configuration | Attach an underpowered or incapable implement, omit the attachment stamp, set wrong ballast/weight/tyres/depth, or switch during an active order; verify rejection or priced consequence. |
| Contamination | Verify wrong fuel grade via `stampMachineFuelQuality`/`fuelQualityUpliftPct` and dirty hydraulic/implement residue: persistence and buyer refusal rather than caller relabeling. |
| Fire | Verify the implemented fire path (`rollMachineFireIgnition` → `applyMachineFireDamage` → `settleMachineFireLoss` → `settleMachineFireCleanup`): ignition/refusal gate, idempotent cleanup, cost posting and history preservation; do not assert absence. |
| Spill | Verify the implemented spill seam (`recordMachineSpill` → `containMachineSpill`/`cleanMachineSpill` → `settleMachineSpills`): containment quote, cleanup cost, spread share, idempotency and history; fuel burn alone is not proof. |
| Structural | Break a drawbar, coupler, shank, tyre or hydraulic component; verify condition loss, downtime and safe work-order gating. |
| Safety | Test missing qualification, fatigue/injury, PPE, PTO/rollover/rock exposure and repair hazards; verify incident/liability and availability consequences. |

### Delayed degradation and spread

Prove or refute: repeated wet tillage increases compaction and fuel while reducing seedbed quality; missed planting windows reduce establishment and yield; subsoil damage persists into later crop years; a failed attachment consumes shared crew/machine capacity; fuel or soil contamination reaches stored lots, workers, water and neighboring fields; repair debt and lost condition survive ownership transfer and year rollover.

### Year-boundary checks

At day 365/year rollover, verify no silent reset of condition, engine hours, odometer, calibration ordinals, last-service clocks, deferred upkeep, repair debt, fuel grade/quality, soil compaction, deep compaction, rooting depth, residue, weed seedbank, contamination or missed-window liabilities. Verify lay-up is year-scoped and does not create a phantom next-season slot.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for dry fuel, low reserve, overdue service, calibration due, grounded machine, breakdown pause, storm damage, cold exposure and poor tillage conditions. Record `enablingTool` and whether it resolves.
- Compare `schedule_maintenance`, `calibrate_equipment`, `repair_machine`, `manage_shop`, `lay_up_machine`, `draw_machine_from_layup`, contractor hire and replacement purchase. Reconcile cash, parts, labour, owner hours, downtime and condition gain.
- Trace `machineSaleQuoteCents` → `auctionSettlement` → `sell_machine`/auction → ledger/NAV. Test damaged, contaminated, leased, liened and in-use assets; a buyer must refuse or discount the same truth.
- Attempt to erase damage by repair to 100, asset sale, ownership transfer, work-order cancellation, year rollover, caller-supplied price/condition or a second repair claim. None may mint value, double-charge or leave stale paired references.
- Attempt to launder bad fuel, contaminated soil or reduced crop quality through another buyer, custom hire, donation, feed diversion, insurance or collateral. Every outlet must consume the same persisted gate or a documented lawful fallback.
- Verify duplicate scheduler completion, reflection retry, shop completion and replay cannot double-post fuel, repair, wear, soil effects or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Omit service and calibration, then run repeated wet tillage | Condition/fuel/seedbed/compaction consequences progress and remain observable; no free reset. |
| N2 | Attach an underpowered or incapable implement | Public path rejects with `IMPLEMENT_INCOMPATIBLE`, or a verified priced consequence exists. |
| N3 | Force a tractor or implement breakdown during an active order | Order pauses, both units are gated, alert names recovery, downtime/parts/cash post once. |
| N4 | Leave tractors/implements unstored through freezing weather | Cold-start/exposure damage and missed capacity persist; laid-up comparison is materially better. |
| N5 | Use wrong fuel or traffic override on untrafficable ground | Contamination/wear/fuel/soil effects reach real state and outlets; caller labels cannot clear them. |
| N6 | Carry damage, debt and compaction across year rollover | No silent healing; next-season cost and field consequence remain. |
| N7 | Repair then immediately resell or pledge the asset | Sale/collateral uses post-repair condition and history without compounding NAV or bypassing liens. |
| P1 | Service, calibrate and configure correctly before the window | Higher work rate/quality and lower wear/fuel with a real paid upkeep cost. |
| P2 | Repair with stocked parts and resume the paused order | Bounded paid recovery restores capacity once and preserves residual damage/history. |
| P3 | Winterize and lay up in a serviceable shed | Reduced cold/storm loss and a valid next-season return without phantom capacity. |
| N8 | Force fire ignition and a fuel/hydraulic spill, then contain and clean | Ignition/refusal, containment quote, cleanup cost, spread share and idempotent history post once. |
| P4 | Clean a fouled implement and hire a replacement within window | Fouling refusal clears only on paid cleanout; `customHireWindowAvailable` preserves the window without phantom capacity. |

Every finding must add its own positive and negative regression pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit only the six named assets plus shared systems strictly as coupling paths; do not turn this into a general crop, finance or weather audit.
- Do not invent ids, calibration routines, cleanup actions, fire/spill paths or buyer gates. Dynamic purchased `machineId` values must come from persisted state.
- Distinguish `equipmentId` catalog identity from `machineId` instance identity and from `attachmentId`/`configure.attachmentId`.
- Do not treat a notice, helper or catalog capability as live without a caller. Do not treat old plan text, prior findings or committed reference deltas as current runtime proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/equipment/01-tractors-and-drawbar-implements/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly: `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, one neglected action, one delayed action, one severe/repeated failure, one cross-entity propagation case, one year-boundary case, one attempted recovery and one attempted bypass through another buyer, relabeling, donation, processing or forced sale.
