# Consequence audit — planters and seeding

Audit what follows neglected, delayed, miscalibrated, misconfigured, contaminated or broken planting equipment. Establish current behavior from source and catalogs before using any prior audit.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not establish status from `plans/`, `deferred/` or old prompt text.
2. Work source-first. Read current catalog/source before `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A schema, helper, constant or notice without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for year-boundary claims and `realism_v1` for zone/grid-specific paths.
5. Runtime behavior is **not re-probed** unless a minimal fixed-seed public-dispatcher probe has explicit operator authorization. Record exact calls/hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Each finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each prior finding as resolved (with implementing source symbol) or still-open with current evidence; do not re-assert a gap that a verified new gate now closes.

## 2. Scope and per-asset coverage matrix

Catalog ids are equipment ids. Opening instances use the same `machineId` and `equipmentId`; purchased instances have generated `machineId`. Record both.

| Asset / current id | Required coverage | Upkeep, calibration, cleaning, winterization | Failure, spread and recovery focus |
|---|---|---|---|
| 8-row planter `planter_8row` | `plant`; tractor mount; 75 hp; 6.1 m; 5 ac/h; seed population, depth, downforce and compaction | `planter` calibration; meters/discs/openers service; clean seed/fertilizer boxes; dry and lay up | Wrong seed plate/rate/depth, skips/doubles, contaminated seed, wet compaction, breakdown, replant cost and crop loss |
| 16-row planter `planter_16row` | `plant`; tractor mount; 150 hp; 12.2 m; 9 ac/h; T2 acquisition/qualification | `planter`; row-unit service; clean folding frames/meters; winterization | Underpowered binding, calibration lapse, hydraulic/row-unit failure, overlap, delayed acreage and replacement/repair economics |
| Potato planter `potato_planter_4row` | `plant`; tractor mount; 150 hp; 3 m; 3 ac/h; crop scope `potato`; seed-piece quality and spacing | `planter`; metering/cup/knife service; clean cut seed and boxes; frost/winter lay-up | Wrong cut seed/spacing/depth, seed-piece contamination, bruising/rot, missed potato window, specialist downtime and stand loss |

For every row, explicitly decide immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement. Do not omit the potato planter because it is a specialist asset.

## 3. Design reading and exact source anchors

Verify definitions and callers; these anchors are not findings by themselves.

- Catalog/opening: `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#parseEquipmentCatalog`; `src/farmbench/engine/scenario.ts#buildStartingState`.
- Configuration: `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`; `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#MACHINE_FACTORY_OPTIONS`, `#resolveFactoryOptions`, `#factoryOptionCapabilityMismatch`, `#factoryOptionsAdjustments`, `#machineWeightFuelUpliftPct`.
- Planting settlement: `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder`; `src/farmbench/engine/soil-grading.ts#compactionUplift`.
- Calibration and seed error: `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#calibrationOverdue`, `#UNCALIBRATED_SEED_ERROR_PCT`, `#planterSeedErrorPct`, `#seedRateErrorPct`, `#unevenEmergencePenaltyPct`, `#UNCALIBRATED_PLANTER_FUEL_UPLIFT_PCT`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#calibrationKindsForMachine`.
- Timing and seed supply: `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`, `#plantingWindowDeadlines`, `#outsideCatalogWindowWarning`, `#plantingFrostStandFails`; `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#FINAL_PLANTING_VOID_FACTOR`; `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre`.
- Wear/failure: `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineGrounded`, `#machineWorkRateFactor`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#applyCalibrationConsequences`.
- Repair/value: `src/farmbench/engine/machinery.ts#repairMachine`, `#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#machineSaleQuoteCents`, `#auctionSettlement`; `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`.
- Scheduler/ledger/NAV: `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`, `#operatorQualifiedForOperation`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.
- Seed, fouling, fire, spill and hire hardening: `src/farmbench/engine/crop-completion.ts#seedLotExitGate`; `src/farmbench/engine/state/foundation-seams.ts#SeedLotContaminationKind`; `src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry`, `#implementFoulingPct`; `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition`, `#settleMachineFireLoss`, `#settleMachineSpills`; `src/farmbench/engine/machinery.ts#recordMachineSpill`, `#cleanMachineSpill`; `src/farmbench/engine/shop.ts#quoteCustomHireReplacement`; `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowAvailable`.

## 4. Numbered causal chain

1. Record planter ids, condition/hours/service/calibration, attachment/options/weight, seed inventory, field soil/weather/window, pending order and opening NAV.
2. Name the reachable omission/delay/misuse/configuration/contamination/failure and public trigger.
3. Identify the first persisted machine, seed, work-order, field, stand, inventory, safety or liability mutation.
4. Derive delayed population/emergence/yield loss, repeated wear, fuel/overlap, compaction, breakdown and debt with bounds and integer quantities.
5. Trace spread to tractor, seed lots, fields/zones, crops, workers, contractors, storage and shared capacity.
6. Prove persistence across ticks, phases and crop years for wear, calibration, seed debt, compaction, failed stands and liabilities.
7. Identify the first observation that exposes cause, severity, affected field/asset, deadline and enabling action.
8. Identify paid recovery: recalibration, cleaning, repair, parts, reseeding, replanting or replacement; prove bounded once-only effect.
9. Trace crop grade/refusal, planter resale/collateral, repair cost and buyer discount from the same persisted truth.
10. Reconcile seed consumption, inventory, cash, receivables, liabilities and NAV exactly once under duplicate completion/replay.
11. Attempt relabeling, seed return/relicense, donation, custom planting, forced sale and ownership-transfer bypasses.
12. Give each chain and the overall prompt one of **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for planters and seeding |
|---|---|
| 1. Triggerable and reachable | Public planting/configuration/maintenance/Night paths can reach every omission, delay, wrong setup, contamination and failure for all three planters. |
| 2. Immediate and stateful | First material effect changes persisted planter/seed/order/field/stand/inventory/safety/liability state. |
| 3. Progressive and bounded | Seed error, emergence loss, wear, fuel, compaction and breakdown worsen under explicit clamps and integer settlement. |
| 4. Propagating | Failure reaches tractor, seed supply, field zones, stand, later operations, workers, contractors and shared capacity through real callers. |
| 5. Persistent | Wear, hours, calibration, seed debt, compaction, failed/thin stands and crop-year history survive their documented boundaries. |
| 6. Observable and actionable | Planting deadlines, stand counts, calibration/service/breakdown alerts and field status disclose cause, severity, ids, deadline and enabling tool before loss. |
| 7. Recoverable at real cost | Calibration, cleaning, repair, parts, reseed/replant and replacement are reachable, bounded and charged once without free full-value restoration. |
| 8. Valued and refused correctly | Crop lots and planter sale/collateral use the same population, contamination, safety and condition truth; no caller label upgrades them. |
| 9. Settled and durable | Seed, fuel, repair, labor, crop inventory, receivables, liabilities and NAV post once and survive snapshots/replay/year rollover. |
| 10. Repeatable and economical | A second season terminates without harness faults; guard paths fail safely and support cost is separate from economic viability. |

For every gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failures and delayed consequences

### Required upkeep matrix

- Service planter and tractor hour/odometer clocks; prove implements and power units share the real working-hour path.
- Calibrate `planter` and tractor `tyres`; verify `calibrationDays` ordinals drive seed error, fuel and wear, not just a status label.
- Clean meters, discs, cup/openers, seed boxes and fertilizer contact parts; verify `cleanImplementToolEntry`/`implementFoulingPct` refusal, cost posting, idempotency and history preservation rather than asserting a missing seam.
- Winterize residual water/chemicals, lubricate/lay up, protect electronics and prove thaw/readiness before spring binding.
- Audit `schedule_maintenance`, shop parts/bays, `repair_machine`, `lay_up_machine` and `draw_machine_from_layup`.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Fail a meter, row unit, hydraulic component, tractor or planter drive; verify order pause, downtime and paired-unit gating. |
| Misuse | Plant too early/cold, too deep, at wrong population, into saturated soil, with excessive ballast or outside the crop window. |
| Wrong configuration | Underpowered tractor, wrong seed plate/attachment/options, missing `configure` stamps, wrong downforce or implement weight. |
| Contamination | Verify contaminated/expired seed via `seedLotExitGate`/`SeedLotContaminationKind` and dirty fertilizer or prior-crop residue; trace stand loss, lot identity and buyer refusal. |
| Fire | Verify the implemented fire path (`rollMachineFireIgnition` → `applyMachineFireDamage` → `settleMachineFireCleanup`): refusal path, idempotent cleanup, cost posting and history preservation; do not assert absence. |
| Spill | Trace seed/fertilizer/hydraulic spill, containment, cleanup cost and soil/water spread; fuel burn is not proof of a spill. |
| Structural | Break a toolbar, row unit, coupler, tyre or drive; verify condition, safe gating, downtime and repair cost. |
| Safety | Test qualification, fatigue/injury, PPE, PTO/ pinch-point and repair exposure; verify incident and availability effects. |

### Delayed degradation, spread and year boundary

Prove or refute: miscalibration causes persistent uneven emergence and yield loss; wet planting causes compaction that survives into later seasons; a breakdown consumes shared crew/machine slots and causes missed windows; contaminated seed or fertilizer reaches stored lots, crops, workers, soil and water; unpaid repairs and lost condition survive sale and year rollover. At rollover, verify no reset of hours, service/calibration ordinals, seed debt, compaction, stand failure, contamination or receivables.

## 7. Observation, recovery, valuation and anti-laundering

- Identify earliest actionable alerts for planting windows, frost, input delivery, stand count, calibration, service, dry fuel, breakdown, wet soil and poor emergence. Verify `enablingTool` names resolve.
- Compare recalibration, cleaning, repair, shop job, reseed/replant, custom planting and replacement. Reconcile seed, cash, labor, owner hours, parts and downtime.
- Trace planter `machineSaleQuoteCents`/auction/collateral and crop lot grade/price. Test damaged, contaminated, leased, liened and in-use planters plus thin/failed/contaminated stands.
- Attempt to erase miscalibration or contamination by repair, relabeling, seed relicensing, lot split, ownership transfer, custom planting, donation, forced sale or year rollover. No free full-value restoration or double charge is allowed.
- Attempt to route unsaleable seed/crop output through a weaker buyer or collateral path; the same condition/safety gate must apply.
- Verify duplicate scheduler completion, reflection retry, shop completion and replay cannot double-consume seed or double-post wear, fuel, repair, crop effects or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Omit planter calibration and plant | Seed error, emergence/yield loss, fuel and observation consequences are live and bounded. |
| N2 | Bind an underpowered/wrong implement or seed plate | Rejection or verified priced consequence; no caller-controlled capability upgrade. |
| N3 | Plant into cold/wet soil or after the window | Gate, frost/crusting/late penalty and replant economics reach persisted state. |
| N4 | Contaminate seed/fertilizer and complete planting | Lot/stand contamination persists and buyer/refusal gates consume it. |
| N5 | Break a planter row unit or tractor mid-order | Order pauses, capacity is lost, repair/parts/downtime post once and recovery is actionable. |
| N6 | Carry wear, seed debt, compaction and failed stands across year rollover | No silent reset; next-season capacity/yield/cash effects remain. |
| N7 | Repair, resell or pledge a miscalibrated/damaged planter | Condition and history price the asset without NAV compounding or lien bypass. |
| P1 | Calibrate, clean and correctly configure before planting | Better population/emergence and lower fuel/wear for a real upkeep cost. |
| P2 | Repair with parts and reseed/replant promptly | Bounded paid recovery changes outcome without minting seed, crop or cash. |
| P3 | Winterize and lay up, then return next season | Lower cold damage and valid capacity return with no phantom slot. |
| N8 | Force fire ignition and spill, then foul an implement | Fire/spill refusal, cleanup cost, fouling refusal and idempotent history post once. |
| P4 | Clean a fouled planter and hire within window | Paid cleanout clears `implementFoulingPct` refusal; `customHireWindowAvailable` preserves the window without minting capacity. |

Every finding must include its own positive/negative pair with exact calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Limit primary scope to the three named planters; shared seed, tractor, field, labor and finance systems are coupling paths only.
- Do not invent calibration, cleaning, contamination, fire/spill or buyer paths. Dynamic purchased ids come from state.
- Distinguish catalog `equipmentId`, instance `machineId`, `attachmentId` and `configure` stamps.
- Do not count helpers/notices/capabilities as live without callers or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/equipment/02-planters-and-seeding/`:

- `README.md` with scope, run identity, evidence classes, overall verdict, separate technical/economic results and caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`.
- `causal-chain-matrix.md` with exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` with severity-ranked exact fixes and positive/negative regressions.
- `verification.md` with source-derived checks, authorized probes if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Use severity Critical/High/Medium/Low as defined in the shared consequence contract.
