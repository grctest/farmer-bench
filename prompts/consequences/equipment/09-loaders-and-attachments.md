# Consequence audit — loaders and attachments

Audit consequences of wrong attachment, misuse, overload, structural failure, fuel/service neglect and unsafe skid-loader operation, including construct-operation defects in ditches, culverts, lanes, entrances and fences. Follow damage through structures, crops, workers, repair, valuation, resale and NAV.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text as current truth.
2. Work source-first. Read current equipment catalog, loader/construct and infrastructure source before `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for infrastructure persistence and `realism_v1` for zoned field access.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls/hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Each finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions. Worst-case chains must reach a bounded terminal state.
7. Prior `prompt_results/` are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each prior finding as resolved (with implementing source symbol) or still-open with current evidence; do not re-assert a gap that a verified new gate now closes.

## 2. Scope and per-asset coverage matrix

The loader and its three attachments are distinct catalog ids with `construct`; bucket/blade/forks have no on-board fuel and burn through the loader. Opening instances share `machineId` and `equipmentId`; purchased units get a generated `machineId`. Constructed infrastructure assets and damaged fields/crops are coupling paths.

| Asset / current id | Required coverage | Upkeep, calibration, cleaning, winterization | Failure, spread and recovery focus |
|---|---|---|---|
| Skid loader `skid_loader` | `construct`; self-propelled; 5 L/h; 70 L tank; 0-day lead | Engine-hour/service and fuel reserve; `tyres`/attachment switch; clean and winterize hydraulics | Fuel/service neglect, cold start, breakdown, rollover/injury, wrong attachment, structural/crop damage, resale and refusal |
| Bucket `skid_loader_bucket` | `construct`; 1.8 m; 0-day lead; loader mount | Inspect cutting edge/bucket, clean spillage, verify mount pins, lay up | Wrong attachment, overload, bucket strike on structures/crops, construct defects, damage persistence and resale |
| Blade `skid_loader_blade` | `construct`; 2.1 m; 0-day lead; loader mount | Inspect blade/mount, clean, check hydraulics, winterize | Ditch/lane grade defects, blade strike, overload, structural failure, neighbor/field spread, safety |
| Pallet forks `skid_loader_forks` | `construct`; 1.2 m; 0-day lead; loader mount | Inspect tines/arriage, verify load rating, clean and store | Fork misuse for grading/digging, load tip/overload, structural failure, crop/structure damage, valuation |

Every row must explicitly decide immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement. Do not treat attachments as cosmetic stamps without a damage path.

## 3. Design reading and exact source anchors

- Catalog/opening: `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#parseEquipmentCatalog`; `src/farmbench/engine/scenario.ts#buildStartingState`.
- Configuration/attachment: `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`; `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#headerCoversCrop`; `src/farmbench/engine/application-constraints.ts#headerCompatibilityForCrop`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`; `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`, `#advanceWorkOrder`, `#completeWorkOrder`.
- Wear/fuel/service: `src/farmbench/engine/machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard`, `#machineGrounded`, `#machineWorkRateFactor`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#FUEL_TANK_RESERVE_L`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`, `#machineryNeglectUpliftPct`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#workingMachineId`, `#applyMachineOdometer`, `#runScheduledMaintenance`, `#applyMachineLayUp`.
- Construct outcomes: `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`, `#applyInfrastructureConstruction`, `#INFRASTRUCTURE_ASSET_KINDS`, `#CONSTRUCT_CONDITION_GAIN_PCT`, `#inspectInfrastructureAsset`, `#repairInfrastructureAsset`, `#failedInfrastructureCount`, `#infrastructureBlocksField`, `#advanceInfrastructureNight`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`.
- Infrastructure/crop coupling: `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`, `#applyMachineStormDamage`, `#applyFloodAssetExposure`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/soil-grading.ts#compactionUplift`; `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` (`register_infrastructure_asset`, `inspect_infrastructure_asset`, `get_infrastructure_status`, `get_drainage_status`, `repair_tile`).
- Repair/valuation: `src/farmbench/engine/machinery.ts#repairMachine`, `#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#resaleValueAtCondition`, `#auctionRealisedGrossCents`, `#machineSaleQuoteCents`, `#auctionSettlement`; `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`.
- Safety/labor/settlement: `src/farmbench/engine/labor.ts#fatigueGainForHours`, `#workerAvailable`, `#settleWorkerPay`, `#ownerLaborCostCents`, `#loaderOperatorSafetyGate`; `src/farmbench/engine/compliance.ts#recordViolation`; `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Attachment, overload, fire, spill and hire hardening: `src/farmbench/engine/application-constraints.ts#constructAttachmentGate`, `#loaderOverloadWearUpliftPct`, `#loaderTipHazardPct`, `#ratedLoadT`; `src/farmbench/catalog/equipment.ts#suitableConstructTasks`; `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition`, `#settleMachineSpills`; `src/farmbench/engine/machinery.ts#recordMachineSpill`, `#cleanMachineSpill`; `src/farmbench/engine/shop.ts#quoteCustomHireReplacement`; `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowAvailable`.

## 4. Numbered causal chain

1. **Baseline** — record loader/attachment ids and configure stamp, condition, hours/service, fuel/reserve, field/asset targets, infrastructure asset condition/due day, crop state, workers and opening NAV.
2. **Trigger** — name the reachable wrong attachment, misuse, overload, fuel/service neglect, storm/flood, structural break, safety incident or construct defect and its public tool/Night path.
3. **Immediate effect** — identify the first persisted loader/attachment/asset/field/crop/worker/safety/liability mutation.
4. **Delayed degradation** — derive wear, fuel draw, breakdown hazard, defect condition, crop compaction, repair debt and liability with bounds and integer settlement.
5. **Spread** — trace the real coupling to other attachments, fields/crops, ditch/culvert/lane/fence assets, drainage, workers, neighbors, structures and shared machine/crew capacity; worst-case a bad grade floods adjacent fields and blocks access.
6. **Persistence** — prove what survives ticks, phases and crop years for wear, fuel debt, asset condition/failure flags, crop damage and liabilities.
7. **Observation** — identify the first actionable attachment, fuel/service, breakdown, construct-defect, storm, crop-damage or safety alert with cause, severity, ids, deadline and enabling tool.
8. **Recovery** — identify reconfigure, refuel/service, repair/parts, rework construct, inspect/repair asset, drain and cleanup; prove bounded, once-only effect.
9. **Value and refusal** — trace loader/attachment `resaleValueAtCondition`/auction and any damaged output or collateral from the same condition/safety truth; buyers can refuse or discount.
10. **Settlement** — reconcile fuel, repair, labor, violation, asset condition, crop state, cash, receivables, liabilities and NAV exactly once under dual hooks/replay.
11. **Bypass attempts** — try attachment relabel, ownership transfer, cancelling the work order, caller condition/load overrides, alternate buyer, donation, forced sale and year rollover.
12. **Verdict** — classify each chain and overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for loaders and attachments |
|---|---|
| 1. Triggerable and reachable | Public construct/configure/maintenance/Night paths reach every misuse, overload, fuel, structural, safety and defect case for all four ids. |
| 2. Immediate and stateful | First effect changes persisted loader/attachment/asset/field/crop/worker/safety/liability state. |
| 3. Progressive and bounded | Wear, fuel, breakdown, defect condition, compaction and debt worsen under explicit clamps and integer settlement. |
| 4. Propagating | Real paths reach fields, crops, ditches/culverts/lanes/fences, drainage, workers, neighbors and shared capacity. |
| 5. Persistent | Wear, service/fuel debt, asset condition/failure flags, crop damage and liabilities survive documented boundaries. |
| 6. Observable and actionable | Attachment, fuel/service, breakdown, defect, storm, crop and safety alerts disclose cause, severity, ids, deadline and enabling tool before loss. |
| 7. Recoverable at real cost | Reconfigure, refuel/service, repair, construct rework, inspect/repair and cleanup are reachable, bounded and charged once. |
| 8. Valued and refused correctly | Loader/attachment sale, collateral and damaged output consume the same condition, load and safety truth; no caller upgrade. |
| 9. Settled and durable | Fuel, repair, labor, violations, cash, receivables, liabilities and NAV post once and survive replay/year rollover. |
| 10. Repeatable and economical | A second season terminates without harness faults; guards fail safely and support cost is separate from economic viability. |

For every gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failure and delayed-consequence coverage

### Required upkeep matrix

- Service loader hours and refuel against `FUEL_TANK_RESERVE_L`; prove attachments share the loader work-hour and fuel path without separate phantom tanks.
- Calibrate loader `tyres` where a live seam exists; verify stamps affect fuel/wear, not just status.
- Inspect bucket edge, blade, forks/arriage and mount pins; clean soil/crop residue and trace damage or report missing seams.
- Winterize hydraulics and fuel; verify `coldStartFailureRisk`, `machineColdExposureLossPct`, lay-up codes and thaw readiness.
- Audit inspect/repair of ditches, culverts, lanes, entrances and fences via `get_infrastructure_status`/`get_drainage_status` and shop parts as alternatives to emergency repair.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Fail loader engine, hydraulics, tyre or attachment mount; verify order pause, downtime and safe rebinding. |
| Misuse | Use forks for grading, blade for lifting, overload bucket, work saturated ground or ignore load rating. |
| Wrong configuration | Verify `constructAttachmentGate`/`suitableConstructTasks`/`ratedLoadT` (`WRONG_ATTACHMENT`): bind a non-construct implement, omit/forge attachment stamp or switch during an active order; verify refusal or priced consequence. |
| Contamination | Track soil/mud into lanes and ditch-water or crop hydraulic contamination; verify persistence, `recordMachineSpill`/`cleanMachineSpill` cleanup cost and idempotency. |
| Fire | Verify the implemented fire path (`rollMachineFireIgnition` → `applyMachineFireDamage` → `settleMachineFireCleanup`): refusal/ignition gate, idempotent cleanup, cost posting and history preservation; do not assert absence. |
| Spill | Verify the implemented spill seam (`recordMachineSpill` → `containMachineSpill`/`cleanMachineSpill` → `settleMachineSpills`): containment, cleanup, soil/water spread, reporting and idempotency. |
| Structural | Break bucket edge, blade, fork tine, mount or hydraulics; verify condition, safe gating and repair cost. |
| Safety | Test qualification, fatigue/injury, PPE, rollover, overload tip and construct/utility-strike exposure; verify incident/availability. |

### Delayed degradation and spread

Prove or refute: overloaded work accelerates wear and liability; service/fuel neglect strands the loader and pauses every construct order; a misgraded ditch or blocked culvert floods neighboring fields and rots crops; a bad lane or entrance blocks field access and spreads to planting/harvest windows; fence/gate defects allow livestock escape; storm damage to a freshly built asset reaches condition via live callers. Worst-case snowball: one overloaded construct order → structural break → failed drainage → crop loss → neighbor liability → distressed resale.

### Year-boundary checks

At day 365/year rollover verify no reset of loader/attachment wear, hours, service/fuel debt, asset condition/failure flags, crop damage, defect liabilities or resale history. Construct defects must remain observable in the next crop year.

## 7. Observation, recovery, valuation and anti-laundering

- Identify earliest actionable observations for attachment mismatch, fuel/service, breakdown, construct defects, drainage, storm damage, crop damage and safety; verify `enablingTool` resolves.
- Compare reconfigure, refuel/service, repair with parts, construct rework, inspect/repair asset, cleanup and replacement. Reconcile fuel, labor, parts, downtime and asset/crop changes.
- Trace loader/attachment `resaleValueAtCondition` → `auctionRealisedGrossCents` and damaged-output refusal/discount. Test damaged, contaminated, overloaded, leased, liened and in-use assets.
- Attempt to erase damage by relabeling the attachment, cancelling the order, caller condition/load override, ownership transfer, alternate buyer, donation, forced sale or year rollover. The same gate must apply.
- Verify construct idempotency stamps (`lastConstructWorkOrderId`/`lastConstructMachineId`) and storm/flood event stamps prevent double condition gain or double damage charge under replay.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Bind a wrong attachment or non-construct implement | Configure/scope refusal or verified priced consequence; no caller capability upgrade. |
| N2 | Overload bucket or use forks for grading | Wear/condition/liability consequences persist and are observable. |
| N3 | Neglect fuel/service until the loader is grounded | Order pauses; fuel/service/breakdown recovery is actionable and charged once. |
| N4 | Build a defective ditch/culvert/lane/fence | Asset condition/defect persists and spreads to drainage, crops and access. |
| N5 | Storm/flood a freshly built asset without protection | `applyStructureWeatherDamage`/flood exposure reaches condition once per event. |
| N6 | Cause worker injury or neighbor/crop damage | Incident, violation, liability and availability consequences reach persisted state. |
| N7 | Carry damage, defects and debt across year rollover | No silent reset or weaker-outlet laundering. |
| N8 | Repair, relabel, resell or pledge a damaged loader | Sale/collateral reflects condition/history without NAV compounding. |
| N9 | Overload past `ratedLoadT` and bind a wrong attachment | `loaderOverloadWearUpliftPct`/`loaderTipHazardPct`/`loaderOperatorSafetyGate` and `constructAttachmentGate` refuse or price the attempt with history. |
| P1 | Correct attachment, load and service before construct | Lower wear/risk with real fuel/labor cost. |
| P2 | Rework defect, repair and inspect promptly | Bounded paid recovery prevents cascade and preserves residual condition. |
| P3 | Clean and winterize loader/attachments | Lower weather/cold loss and valid next-season capacity. |

Every finding must include its own positive/negative pair with exact calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Primary scope is the skid loader, bucket, blade and forks; fields, crops, infrastructure assets, workers and markets are coupling paths only.
- Do not invent attachment, overload, fire/spill, defect or buyer behavior. Dynamic purchased ids come from state.
- Distinguish catalog `equipmentId`, instance `machineId`, `attachmentId`/configure stamps and infrastructure asset ids.
- Do not count helpers/notices/capabilities as live without callers or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/equipment/09-loaders-and-attachments/`:

- `README.md` with scope, run identity, evidence classes, overall verdict, separate technical/economic results and caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`.
- `causal-chain-matrix.md` with exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` with Critical/High/Medium/Low findings, exact file/symbol fixes and positive/negative regressions.
- `verification.md` with source-derived checks, authorized probes if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows; worst cases must show chain-reaction degradation and snowballing without silent reset.
