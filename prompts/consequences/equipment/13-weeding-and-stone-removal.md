# Consequence audit — weeding and stone removal

Audit consequences of skipped, delayed, mistimed or poorly executed stone picking and mechanical/inter-row weeding. Follow the omission from persisted field stone and weed seedbank through implement damage, crop injury, soil compaction, multi-season weed pressure, buyer/field-value consequences, repair, ledger and NAV.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Treat `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old audit text to establish current status.
2. Work source-first. Read the current equipment catalog, weed/stone and field-operation implementation before consulting `prompt_results/`. Prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for multi-season seedbank claims and `realism_v1` where zone/grid weed spread matters.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and positive/negative regressions.
7. Prior `prompt_results/` are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each prior finding as resolved (with implementing source symbol) or still-open with current evidence; do not re-assert a gap that a verified new gate now closes.

## 2. Scope and per-asset coverage matrix

Catalog ids are equipment ids. Opening `MachineState.machineId` and `equipmentId` both equal these ids; purchased units receive a generated `machineId`, so always record both values. All three implements are tractor-mounted and not in `starting_fleet`, so acquisition and a compatible tractor are prerequisites.

| Asset / current id | Required coverage | Upkeep, calibration, cleaning, winterization | Failure, spread and recovery focus |
|---|---|---|---|
| Stone picker `stone_picker` | `stone_pick`; T1 tractor mount, 75 hp required, 2.4 m, 3 ac/h, 1,500,000¢ / 787,500¢ / 33,750¢, 0-day lead | `cultivator_depth` calibration, shank/basket/point inspection, clean stone hopper, winter lay-up | Skipped picking, field stone load, later implement/harvest damage, stone bruise dockage, crop injury, compaction, repair/resale |
| Mechanical weeder `mechanical_weeder` | `weed`; T1 tractor mount, 75 hp required, 6.1 m, 900,000¢ / 472,500¢ / 20,250¢, 0-day lead | Cultivation calibration, tine/coulter inspection, clean residue, winter lay-up | Skipped/mistimed weeding, weed escape, seedbank buildup, crop injury, compaction, weed-pressure spread, repair/resale |
| Row hoe `row_hoe` | `weed`; T1 tractor mount, 75 hp required, 6.1 m, 400,000¢ / 210,000¢ / 9,000¢, 0-day lead | Inter-row/depth calibration, hoe inspection, clean residue, winter lay-up | Wrong inter-row timing/conditions, crop injury, missed weed window, seedbank buildup, compaction, buyer/field-value loss, repair |

All rows must explicitly cover wrong timing/conditions, seedbank persistence, implement damage, crop injury, multi-season weed pressure, buyer/field-value consequences and paid repair.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Catalog/opening: `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#parseEquipmentCatalog`; `src/farmbench/engine/scenario.ts#STRUCTURES`, `#buildStartingState` (field `F-001` and `initialStoneLoadForTexture`).
- Stone outcomes: `src/farmbench/engine/soil-grading.ts#initialStoneLoadForTexture`, `#stoneDamageProbability`, `#stoneBruiseRiskPct`, `#stoneBruiseDockagePct`, `#stoneQualityFactor`, `#stoneCeilingByCrop`, `#STONE_CEILING_BY_CROP`, `#STONE_SENSITIVE_CROPS`, `#isStoneSensitiveCrop`, `#stoneDockageSensitivityForCrop`, `src/farmbench/engine/soil-grading.ts#compactionUplift`.
- Weed/seedbank: `src/farmbench/engine/application-constraints.ts#mechanicalSeedbankAfter`, `#weedSeedBankEntryAfterControl`, `#weedPassTimingOutcome`, `#weedToolForOrder`, `#weedToolDecision`, `#weedSeedBaseReturn`, `#weedStageFromSeedbank`; `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `#projectWeedSeedbank`; `src/farmbench/engine/crop-quality.ts#rotationWeedPressure`; `src/farmbench/engine/pests.ts#pestTreatmentChargeCents`; `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts`.
- Work-order/settlement: `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `#machinePhysicsForOrder`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement`.
- Calibration/wear/repair: `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#calibrationOverdue`; `src/farmbench/engine/machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard`, `#machineGrounded`, `#GROUNDED_CONDITION`, `#machineWorkRateFactor`, `#machineFuelBurnL`, `#machineHoursUntilService`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`, `#repairMachine`, `#repairQuoteCents`, `#repairDowntimeDays`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#runScheduledMaintenance`, `#applyMachineLayUp`.
- Valuation/settlement: `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#auctionSettlement`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Resistance, fouling, fire and spill hardening: `src/farmbench/engine/application-constraints.ts#RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`, `#resistanceStampAfterPass`, `#crossFieldResistanceUplift`; `src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry`, `#implementFoulingPct`; `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition`, `#settleMachineSpills`; `src/farmbench/engine/machinery.ts#recordMachineSpill`, `#cleanMachineSpill`.

## 4. Numbered causal-chain method

1. Record implement ids, condition/hours/service/calibration, compatible tractor, field stone load, weed seedbank/stage, soil compaction/moisture, crop stage and opening NAV.
2. Name the reachable omission, delay, wrong timing, wet/frozen condition, wrong depth or implement breakdown and its public trigger.
3. Identify the first persisted implement, field stone, weed seedbank, crop injury, compaction, inventory or liability mutation.
4. Derive escape/seedbank return, stone bruise dockage, compaction, wear, breakdown hazard and missed-window debt with bounds and integer settlement.
5. Trace spread to later implements/harvesters, adjacent fields sharing equipment/crew, stored lots, buyers/field value and neighbors through real callers.
6. Prove persistence across ticks/phases/years for stone load, seedbank, resistance, compaction, wear, debt and damaged output.
7. Identify the first observation with cause, severity, affected ids, deadline and enabling recovery before irreversible loss.
8. Identify paid recovery: calibration, cultivation pass, stone pick, treatment charge, repair, parts/downtime or replacement; prove once-only bounded effects.
9. Trace crop quality/grade/refusal and implement resale/collateral from the same persisted stone/weed/condition truth; a buyer must refuse or discount damaged output.
10. Reconcile repair, treatment, crop sales, receivables, liabilities and NAV exactly once under retries/replay.
11. Attempt override, relabel, alternate buyer, donation, feed diversion, custom hire/weed service, insurance, salvage or collateral bypasses.
12. Classify each chain and overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical/economic results; report worst-case, snowballing and multi-season chain reactions explicitly.

## 5. All ten consequence gates

| Gate | Required proof for weeding and stone removal |
|---|---|
| 1. Triggerable and reachable | Public work-order/scouting/maintenance/Night paths reach every skipped, delayed, mistimed, wet/frozen and breakdown case for all three implements. |
| 2. Immediate and stateful | First material effect changes persisted implement condition, field stone load, weed seedbank/stage, crop injury, compaction or liability. |
| 3. Progressive and bounded | Seedbank/escape, stone bruise risk, compaction, wear and debt worsen under explicit clamps and integer settlement. |
| 4. Propagating | Real callers reach later implements/harvesters, adjacent fields, stored lots, buyers/field value, neighbors and shared capacity. |
| 5. Persistent | Stone load, seedbank, resistance, compaction, wear, debt and damaged output survive documented ticks/phases/years. |
| 6. Observable and actionable | `weedManagementAlerts`, field/scouting observations, `get_machinery_status` and `get_upkeep` disclose cause, ids, deadline and recovery in time. |
| 7. Recoverable at real cost | Re-pass, treatment, calibration, repair and replacement are reachable, bounded and charged once without erasing history. |
| 8. Valued and refused correctly | Every crop/storage outlet consumes the same stone/weed/grade truth; no caller label or weaker outlet launders damaged output. |
| 9. Settled and durable | Treatments, repairs, crop sales, receivables, liabilities and NAV post once and survive replay/year rollover. |
| 10. Repeatable and economical | A second season reaches terminal state without harness faults; guard paths fail safely and support cost is separate from economic viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failures and delayed consequences

### Required upkeep matrix

- Calibrate depth/tine/coulter settings via `calibrateToolEntry` and `calibrationOverdue`; prove stamps reach `mechanicalSeedbankAfter` and crop-injury settlement.
- Service each implement against `machineHoursUntilService`; distinguish machine service from dated field scouting.
- Clean stone hopper and weeder residue; verify cleanImplementToolEntry/implementFoulingPct refusal, cost posting, idempotency and history preservation rather than asserting a missing seam.
- Winterize with `lay_up_machine`/`applyMachineLayUp`, covered shed capacity and `coldStartFailureRisk`/`machineColdExposureLossPct`.
- Audit treatment cost (`pestTreatmentChargeCents`) and custom-hire as alternatives to an emergency re-pass.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Force condition/hour/neglect/cold-start hazards; verify an implement can stop the same order and that grounding prevents rebinding. |
| Misuse | Weed/stone-pick at the wrong stage, on wet/frozen ground, at excessive depth/speed, or with the wrong implement; trace injury, compaction and wear. |
| Wrong configuration | Wrong tractor/attachment, missing calibration, stale depth or depth-gauge value; verify rejection or priced consequence. |
| Contamination | Verify contaminated field/stone debris reaching stored lots or buyer grade with persistence, refusal and history preservation; do not assert absence. |
| Fire | Verify the implemented fire path (rollMachineFireIgnition -> applyMachineFireDamage -> settleMachineFireCleanup) with refusal/ignition gate, idempotent cleanup, cost posting and history preservation. |
| Spill | Verify the implemented spill seam (recordMachineSpill -> cleanMachineSpill -> settleMachineSpills) with containment quote, cleanup cost, idempotency and history; wear alone is not proof. |
| Structural | Break shank, tine, coupler, basket or tyre; verify condition loss, downtime, safety gating and repair cost. |
| Safety | Test operator qualification, fatigue and repair/rock exposure; verify incidents and availability consequences. |

### Delayed degradation, spread and year boundary

Prove or refute: skipped weeding raises weed stage and seedbank return into later seasons (`advanceWeedSeedbank`, `projectWeedSeedbank`, `rotationWeedPressure`); an unremoved stone load increases `stoneDamageProbability` and bruise dockage on later implements and at harvest; mistimed passes injure crops; wet passes add `compactionUplift`; a broken implement consumes shared crew/tractor capacity and misses windows. Worst-case chains must snowball across all three implements and into field value. At rollover verify no reset of stone load, seedbank, compaction, wear, debt or damaged output.

## 7. Observation, recovery, valuation and anti-laundering

- Identify earliest scouting/weed-alert, field-condition, calibration/service and implement observations; verify severity, ids, deadline and registered `enablingTool`.
- Compare `calibrate_equipment`, re-pass, `pestTreatmentChargeCents`, `repair_machine`, `manage_shop`, lay-up, contractor hire and replacement. Reconcile cash, parts, labour, downtime and bounded condition/quality gain.
- Trace implement resale → `auctionSettlement` → `sell_machine`, and crop/storage sale from the same stone/weed/grade truth. Test damaged, leased, liened and in-use assets and downgraded lots.
- Attempt to erase seedbank/stone/compaction by relabeling, year rollover, implement sale, ownership transfer, caller-supplied grade or a second repair claim. None may mint value, double-charge or leave stale paired references.
- Attempt to launder damaged/downgraded output through another buyer, donation, feed diversion, custom processing, insurance or collateral. Every outlet must consume the same gate or a documented lawful fallback.
- Verify duplicate work-order completion, reflection retry and replay cannot double-post seedbank, stone, compaction, treatment, wear or NAV effects.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Skip weeding and stone picking through the season | Seedbank/stone/grade consequences progress and remain observable; no free reset. |
| N2 | Weed or pick at wrong stage on wet/frozen ground | Timing/condition gate or priced injury/compaction consequence reaches persisted field state. |
| N3 | Use wrong/misconfigured implement or depth | Gate rejects or a verified injury/wear consequence exists. |
| N4 | Break an implement mid-pass | Order pauses, alert names recovery, downtime/parts/cash post once. |
| N5 | Carry unremoved stone into harvest | `stoneDamageProbability`/bruise dockage reaches stored lots and buyer refusal/downgrade. |
| N6 | Carry seedbank, compaction and debt across year rollover | No silent reset; next-season weed pressure and cost remain. |
| N7 | Repair, then resell or pledge an implement | Sale/collateral uses post-repair condition and history without NAV compounding. |
| N8 | Route downgraded crop to donation/another buyer | Same grade gate applies; no weaker-outlet laundering or cash mint. |
| N9 | Repeat same-mode passes and foul an implement, then spill | resistanceStampAfterPass accrual, crossFieldResistanceUplift spread, fouling refusal and spill cleanup post once with history. |
| P1 | Timely, correctly configured passes | Lower seedbank/stone/injury and compaction for real paid upkeep. |
| P2 | Paid treatment and prompt repair | Bounded recovery without duplicate charge or erased seedbank history. |
| P3 | Winterize and lay up correctly | Lower cold/storm loss and a valid next-season return. |

Every finding must add its own positive/negative pair with exact calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Primary scope is `stone_picker`, `mechanical_weeder` and `row_hoe`; crop quality, pests, tillage, storage and markets are coupling paths only.
- Do not invent stone, weed, timing, contamination or buyer behavior. Dynamic purchased `machineId` values come from persisted state.
- Distinguish `machineId`, `equipmentId`, field id, lot id and weed/stone state stamps.
- Do not count advisory helpers/notices/capabilities as live without callers or use old plans/prior audits as proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/equipment/13-weeding-and-stone-removal/`:

- `README.md` with scope, run identity, evidence classes, verdict, separate technical/economic results and caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`.
- `causal-chain-matrix.md` with exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` with Critical/High/Medium/Low findings, exact file/symbol fixes and positive/negative regressions.
- `verification.md` with source-derived checks, authorized probes if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows.
