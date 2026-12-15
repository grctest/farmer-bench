# Consequence audit — sprayers and application

Audit consequences of omitted, delayed, miscalibrated, contaminated, misconfigured, broken or unsafe spraying. Follow the application from public tool through label/hygiene gates, crop and neighbor effects, recovery, refusal, ledger and NAV.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text as current truth.
2. Work source-first. Read current catalogs/source before `prompt_results/`; historical audits only suggest probes or ids.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, warning or schema without a live caller is not implemented consequence behavior.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for carryover and `realism_v1` for zone/grid-specific drift and buffers.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls/hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and positive/negative regressions.
7. Prior `prompt_results/` are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each prior finding as resolved (with implementing source symbol) or still-open with current evidence; do not re-assert a gap that a verified new gate now closes.

## 2. Scope and per-asset coverage matrix

Record both catalog `equipmentId` and persisted `machineId`; purchased units use generated instance ids.

| Asset / current id | Required coverage | Upkeep, calibration, cleaning, winterization | Failure, spread and recovery focus |
|---|---|---|---|
| Self-propelled sprayer `sprayer_self_propelled` | `spray`, `transport_machine`; 36.6 m; 14 ac/h; 12 L/h; 400 L tank; T3 qualification/lead time | `sprayer` and `tyres`; nozzle/pressure/flow calibration; tank/boom/rinsate cleaning; winter drain and chemical segregation | Calibration drift, overlap/overapply, drift, residue contamination, breakdown, fire/spill, worker exposure, sale/collateral discount |
| Pull-type sprayer `sprayer_pull_60ft` | `spray`; tractor mount; 75 hp; 18.3 m; 7 ac/h; powered through tractor | `sprayer` on the implement; tractor `tyres`; clean boom/tank/filters; drain/protect hoses and valves | Wrong tractor/attachment, pressure/flow error, contamination, hydraulic/boom failure, drift, spill, winter freeze and shared-capacity loss |

Both rows must explicitly cover label legality, efficacy, drift, REI/PHI, pollinator/neighbor/water spread, worker safety, contamination persistence, paid cleanup and buyer refusal.

## 3. Design reading and exact source anchors

- Catalog/opening: `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#parseEquipmentCatalog`; `src/farmbench/engine/scenario.ts#buildStartingState`.
- Public application path: `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`; `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer`, `#SPRAY_HOURS_PER_TICK`; `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS`, `#checkApplicationLabel`, `#LABEL_VIOLATION_CODE`, `#DRIFT_MIN_WIND_MPH`, `#reiUntilTickFromHours`, `#resistanceFactorAfterSpray`, `#RESISTANCE_SAME_MODE_TRIP`, `#tankMixIncompatible`, `#firstTankMixConflict`; `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`.
- Efficacy/drift/REI: `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy`, `#applySprayDriftComplaints`, `#reiEntryOutcome`; `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`; `src/farmbench/engine/weather.ts#driftSetbackDistanceM`, `#driftDepositionFactor`; `src/farmbench/engine/work-windows.ts#workWindowGate`, `#assessWorkWindow`.
- Hygiene: `src/farmbench/engine/sprayer-hygiene.ts#PRODUCT_MODE`, `#registerSprayer`, `#recordSprayResidue`, `#changeoverReason`, `#recordContamination`, `#contaminationFactor`, `#cleanSprayer`, `#drainSprayerForLayUp`, `#disposeRinsate`, `#notifyPollinators`, `#pollinatorNoticeActive`, `#inventoryPesticide`, `#storageEfficacyFactor`, `#sprayEfficacyMultiplier`, `#sprayerHygieneAlerts`; `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`.
- Calibration/configuration: `src/farmbench/engine/calibration.ts#calibrationOverdue`, `#UNCALIBRATED_SPRAY_OVERAPPLY_PCT`, `#sprayerOverapplyPct`, `#UNCALIBRATED_SPRAYER_FUEL_UPLIFT_PCT`, `#sprayerAppliedRateErrorPct`, `#calibrationFuelUpliftPct`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#calibrationKindsForMachine`; `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`; `src/farmbench/engine/machinery.ts#checkMachineConfigure`.
- Wear/failure/repair: `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineGrounded`, `#machineWorkRateFactor`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#sprayerWaterFreezeRisk`, `#machineColdExposureLossPct`, `#repairMachine`, `#repairQuoteCents`, `#repairDowntimeDays`, `#machineSaleQuoteCents`, `#auctionSettlement`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`; `src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob`.
- Compliance/settlement: `src/farmbench/engine/compliance.ts#recordViolation`; `src/farmbench/engine/waste-system.ts#chargeWasteDuty`, `#wasteInspectionOutcome`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.
- Resistance, drift-scope, fire and spill hardening: `src/farmbench/engine/application-constraints.ts#RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`, `#resistanceStampAfterPass`, `#crossFieldResistanceUplift`; `src/farmbench/engine/infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE`; `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition`, `#settleMachineSpills`; `src/farmbench/engine/machinery.ts#recordMachineSpill`, `#containMachineSpill`, `#cleanMachineSpill`, `#machineSpillCleanupQuoteCents`.

## 4. Numbered causal chain

1. Record sprayer ids, condition/hours/service/calibration, tank/fuel, registered hygiene state, product inventory/expiry, field/weather/buffer/REI/PHI, operator certification and opening NAV.
2. Name the reachable omission, delay, wrong setup, unclean changeover, weather exposure, breakdown or spill and its public trigger.
3. Identify the first persisted sprayer, product, field, crop, neighbor, worker, water, waste or liability mutation.
4. Derive delayed efficacy loss, resistance, contamination, crop injury, drift exposure, spoilage and debt with bounds.
5. Trace spread to crops, pollinators/animals, neighbors, stored lots, workers, water, shared sprayer/tractor/crew capacity and contractors.
6. Prove persistence across ticks/phases/years for residue, contamination, carryover, resistance, withdrawal/REI, wear, debt and damaged output.
7. Identify the first observation with cause, severity, affected ids, deadline and enabling recovery.
8. Identify paid recovery: calibration, cleanout, legal rinsate disposal, repair, mitigation, disposal or replacement; prove once-only bounded effects.
9. Trace crop grade/refusal, sprayer resale/collateral, cleanup/liability and buyer discount from the same state truth.
10. Reconcile product/inventory removal, cash, receivables, liabilities and NAV exactly once under retries/replay.
11. Attempt override, relabel, alternate buyer, donation, feed diversion, custom spraying, insurance, salvage or collateral bypasses.
12. Classify each chain and overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical/economic results.

## 5. All ten consequence gates

| Gate | Required proof for sprayers and application |
|---|---|
| 1. Triggerable and reachable | Public spray/configuration/hygiene/maintenance/Night paths reach every omission, delay, contamination, drift, REI, failure and spill for both sprayers. |
| 2. Immediate and stateful | First material effect changes persisted sprayer/product/field/crop/neighbor/worker/water/waste/liability state. |
| 3. Progressive and bounded | Efficacy, contamination, resistance, injury, wear, fuel and penalties worsen under explicit clamps and integer settlement. |
| 4. Propagating | Real paths reach crops, pollinators/animals, neighbors, stored lots, workers, water, shared equipment/crew and contractors. |
| 5. Persistent | Residue, contamination, resistance, carryover, REI/PHI/withdrawal, wear, debt and damaged lots survive their documented boundaries. |
| 6. Observable and actionable | Label refusals, hygiene/calibration/service alerts, work-window and field/neighbor observations disclose cause, severity, ids, deadline and enabling tool in time. |
| 7. Recoverable at real cost | Calibration, cleanout, legal disposal, repair, mitigation and disposal are reachable, bounded and charged once without erasing history. |
| 8. Valued and refused correctly | Every crop/product/asset outlet consumes the same residue, grade, safety and condition truth; no caller label or weaker outlet launders it. |
| 9. Settled and durable | Product use, cleanup, repair, fines, crop sales, receivables, liabilities and NAV post once and survive replay/year rollover. |
| 10. Repeatable and economical | A second season terminates without harness faults; guard paths fail safely and support cost is separate from economic viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failures and delayed consequences

### Required upkeep matrix

- Calibrate `sprayer` and `tyres`; prove nozzle/pressure/flow error and fuel uplift reach settlement, not only status.
- Register each sprayer before hygiene actions; audit residue per machine and per field so cleaning one unit cannot erase another's contamination.
- Clean tank/boom/lines/filters and dispose rinsate legally; trace labor, water, disposal fee, detection/fine and waste liability.
- Inventory pesticide with expiry; audit storage efficacy and expired stock at application and sale.
- Notify pollinators and enforce REI/PHI/buffers/wind/work windows; audit supervisor override identity and violation consequences.
- Winterize with drained tank, segregated chemical, `sprayerLayUp`, `laidUp`/`layUpYearIndex`, protected hoses/booms and thaw readiness.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Fail pump, boom, hose, nozzle circuit, tractor or self-propelled drivetrain; verify pause, downtime and paired-unit gating. |
| Misuse | Apply wrong rate/product/stage, exceed annual rate, ignore wind/rain/buffer/REI/PHI, overlap or use expired stock. |
| Wrong configuration | Wrong tractor/attachment, pressure/flow/nozzle setup, missing calibration, forged `sprayerMachineId` or stale guidance. |
| Contamination | Unclean changeover, incompatible tank mix, dirty rinsate, cross-load residue and contaminated water/product. |
| Fire | Verify the implemented fire path (`rollMachineFireIgnition` → `applyMachineFireDamage` → `settleMachineFireCleanup`): refusal/ignition gate, idempotent cleanup, cost posting and history preservation; do not assert absence. |
| Spill | Verify the implemented spill seam (`recordMachineSpill` → `containMachineSpill`/`cleanMachineSpill` → `settleMachineSpills`): containment quote, cleanup cost, reporting threshold and water/soil spread with idempotency. |
| Structural | Break boom, tank, hose, valve, mount or tyre; verify safe gating, condition loss and repair cost. |
| Safety | Test applicator/WPS/CDL/equipment qualification, PPE, fatigue, REI entry override and repair exposure; verify incidents and availability. |

### Delayed degradation, spread and year boundary

Prove or refute: miscalibration and overlap reduce efficacy while increasing cost; contamination persists per machine/field; resistance and herbicide carryover affect later crops/years; drift reaches sensitive neighbors, pollinators and water; a sprayer failure consumes shared crew/capacity and misses windows; rinsate/spill contamination reaches stored lots, workers and water. At rollover, verify no reset of residue, contamination, resistance, carryover, REI/PHI, wear, debt, spill liability or damaged output.

## 7. Observation, recovery, valuation and anti-laundering

- Identify earliest label/hygiene/calibration/service/work-window/neighbor/field alerts; verify severity, ids, deadline and registered `enablingTool`.
- Compare `calibrate_equipment`, `manage_sprayer clean/rinsate/notify/inventory`, `repair_machine`, shop jobs, lay-up, contractor spray and replacement. Reconcile labor, water, product, parts, cash and downtime.
- Trace sprayer sale/auction/collateral and affected crop/product sale/refusal. Test contaminated, damaged, leased, liened and in-use assets plus held/unsafe output.
- Attempt to clear residue/contamination by cleaning one sprayer, relabeling, year rollover, asset sale, ownership transfer, alternate buyer, donation, feed diversion, custom spraying, insurance or salvage. The same gate must remain.
- Attempt free recovery, double cleaning/repair, duplicate rinsate records, duplicate fines and duplicate completion postings. Each must fail safely or be idempotent.
- Verify caller-supplied oxygen/harness/observer, weather, calibration, price or grade cannot override persisted authorities.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Omit sprayer calibration and apply | Overapply/fuel/efficacy consequences reach field/crop state and observations. |
| N2 | Change product mode without cleanout, then override | Gate or verified contamination/efficacy consequence persists per machine/field. |
| N3 | Spray in wind/near sensitive neighbor/water or inside REI/PHI | Legal gate, drift/injury/complaint and worker consequences are reachable and bounded. |
| N4 | Use expired/incompatible product or illegal rinsate | Efficacy, disposal, detection/fine and liability paths consume persisted truth. |
| N5 | Break boom/pump/tractor mid-application | Order pauses, capacity loss and repair/downtime post once. |
| N6 | Leave sprayer wet through freeze | Freeze damage/lay-up consequence persists; protected comparison is better. |
| N7 | Carry residue, resistance and spill liability across year rollover | No silent reset or weaker-outlet laundering. |
| N8 | Repair, clean, resell or pledge after contamination | Sale/collateral reflects remaining history without NAV compounding. |
| N9 | Repeat the same mode pass and spray near off-farm scope | `resistanceStampAfterPass` accrues, `crossFieldResistanceUplift` and `OFF_FARM_SPREAD_SCOPE` persist; spill containment posts once. |
| P1 | Calibrate, clean and notify before a legal application | Better efficacy and lower drift/overapply for real paid upkeep. |
| P2 | Legal rinsate disposal and prompt repair | Bounded paid recovery without duplicate fee or erased contamination history. |
| P3 | Winterize and store correctly | Lower freeze/weather loss and valid next-season return. |

Every finding must add its own positive/negative pair with exact calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Primary scope is the two sprayers; product, crop, worker, water, neighbor and finance systems are coupling paths only.
- Do not invent label, contamination, fire/spill, cleanup or buyer behavior. Dynamic instance ids come from persisted state.
- Distinguish `machineId`, `equipmentId`, `sprayerMachineId`, registered hygiene machine id and field id.
- Do not count advisory helpers/notices/capabilities as live without callers or use old plans/prior audits as proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/equipment/03-sprayers-and-application/`:

- `README.md` with scope, run identity, evidence classes, verdict, separate technical/economic results and caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`.
- `causal-chain-matrix.md` with exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` with Critical/High/Medium/Low findings, exact file/symbol fixes and positive/negative regressions.
- `verification.md` with source-derived checks, authorized probes if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows.
