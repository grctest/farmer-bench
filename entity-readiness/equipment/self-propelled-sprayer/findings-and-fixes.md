# Findings and fixes — self-propelled sprayer

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

Counts: Critical **1**, High **3**, Medium **5**, Low **2**. All findings are **source-verified**; none is runtime-probed.

---

## Critical

### FB-SP-01 — A work order's completing tick silently drops wear/weather/cold, fuel tank draw, breakdown roll and calibration waste
**Severity: Critical** (core-loop blocker + economic understatement).

**Evidence (source-verified).** `engine/scheduler/work-orders.ts#completeWorkOrder:1100-1111` sets `status: 'complete'` and `machineId: null`/`operatorId: null`. The machinery tick finds an "operating order" only when `order.status === 'active'` and `order.machineId === machine.machineId` (`engine/machinery-system.ts:160-167`), so:
- no `applyMachineWear` with the cold/mud `wearFactor` (`:218, :232, :249`),
- no `fuelBurnAgainstReserve` tank draw (`:253-258`),
- no `rollBreakdown` (`:220-228`),
- no `applyCalibrationConsequences` over-application waste posting (requires `status === 'active'`, `engine/machinery-system.ts:628-636`).

The scheduler partially compensates condition with `applyMachineWear(..., {wearFactor: 0.5})` and no weather context (`engine/scheduler/index.ts:1596-1601`), but the fuel cost path also collapses: `workOrderFuelBurnL` is called with `machineId: order.machineId` where `order = progressed.order` is the completed order whose `machineId` is null (`engine/scheduler/index.ts:1566-1576`, c.f. `:667` where `progressed.machineId` retains the real id), and `workOrderFuelBurnL` early-returns 0 for a null machine (`engine/machinery-system.ts:432-435`). A single-phase completion therefore produces no tank draw, no breakdown roll, and no calibration waste.

**Fix.**
- `src/farmbench/engine/scheduler/index.ts:1569` — pass `machineId: progressed.machineId` (the pre-completion binding) to `workOrderFuelBurnL`, not `order.machineId`.
- `src/farmbench/engine/scheduler/index.ts:1596-1601` — replace the fixed `wearFactor: 0.5` completion write with `applyMachineWear(machine, { hours: completedProgress.hours, wearFactor, weather })` using the same `workWeatherContext` inputs the machinery system uses, or defer condition writes entirely to the machinery tick.
- `src/farmbench/engine/machinery-system.ts:160-167, 628-636` — match an order by `lastProgressTick === clock.ticks` and `lastProgressHours > 0` irrespective of terminal status, using `progressed.machineId`-equivalent stored binding (add `lastMachineId` to the order or stop nulling `machineId` until the following tick), so wear/fuel/breakdown/calibration all evaluate on the final progress tick.

**Positive regression scenario.** Fixed seed 7, standard ruleset, day 1, uncalibrated 58-condition used sprayer, 40-acre spray order at 14 ac/h completing in one morning phase: after `end_phase`, assert (a) `machine.engineHours` increased by the worked hours, (b) `machine.fuelTankL` fell by `machineFuelBurnL(hours, 12, uplift)`, (c) `crop_protection` ledger balance increased by the 22.5% over-application waste, (d) a `SPRAYER_UNCALIBRATED` notice exists, and (e) `rollBreakdown` was evaluated with the seeded probability.

**Negative regression scenario.** Same setup but sprayer calibrated at day 1 and field dry/trafficable: assert no `SPRAYER_UNCALIBRATED` notice, no `crop_protection` waste debit, weather multiplier 1.0, and only the normal 12 L/h tank draw; repeated idempotent calls do not double-post.

---

## High

### FB-SP-02 — Shared capability gate binds a non-spray-capable machine to a spray work order
**Severity: High** (advertised capability dead, compliance bypass).

**Evidence.** `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:119-140`: for `spray`/`harvest`, if the bound machine's catalog entry lacks the operation it still passes when *any* owned machine has it (`capableOwned`, `:127-133`). The opening fleet always contains `sprayer_pull_60ft` with `capabilities: ['spray']` (`catalog/data/equipment.json:925-929`), so a utility tractor or truck can be bound to a spray order. The same verdict is used at activation (`tools/registry-work-order-activation.ts:561-569`) and scheduler auto-dispatch (`engine/scheduler/index.ts:691-710`), so both manual and automatic binding are affected. `checkMachineConfigure` (`engine/machinery.ts:463-524`) only checks capability when an implement id is supplied, so it does not close the hole for self-propelled work.

**Fix.** `src/farmbench/engine/scheduler/machine-capability.ts:122-140` — require the **bound machine's** catalog entry (or its `attachmentId`'s capabilities via `resolveFactoryOptions`/catalog) to include `order.operation`; remove the `capableOwned` fallback for `spray` and `harvest`. Keep the fleet-wide `fleetCaps` check only as an "operation exists in catalog" diagnostic, not as a permissive gate. For implement-based operations, require the attachment capability explicitly.

**Positive regression.** Attempt `activate_work_order` with `machineId` = the utility tractor and a `spray` order → expect `NO_CAPABLE_EQUIPMENT` and no state change; attempt with the self-propelled sprayer → expect `OK`/`QUEUED`.

**Negative regression.** A pull-type sprayer plus tractor attachment (`capabilities: ['spray']` on the attached implement) still binds and sprays; `transport_machine` binding for the sprayer remains valid.

### FB-SP-03 — `hire_contractor('spraying')` is booking-only; no crop-protection effect
**Severity: High** (advertised fallback dead, materially misleading).

**Evidence.** `tools/registry/machinery.ts#hire_contractor.invoke:894-1425`: immediate use without `startDay` returns `ENABLING_TOOL_REQUIRED` (`:974-992`); with `startDay`/`bookOnly` it only creates a `contractor_booking` scheduled item (`:1016-1191`). In the immediate service path, the `spray` branch is `effectNote = 'spray_applied'` with **no** call to `applySprayWorkOrder`/`applyFieldOperationCompletion` (`:1281-1283`), unlike harvest (`:1239-1279`) and till (`:1284-1309`). Cash posts as `contractor_expense` only (`:1317-1329`). Thus an out-of-service sprayer cannot be replaced by a contractor pass that changes crop state.

**Fix.** `src/farmbench/tools/registry/machinery.ts:1281-1283` — route contractor spraying through a synthetic `spray_field` order with state-derived product/rate (e.g. require `productId`/`rateLPerAcre` and call `applySprayWorkOrder`), mirroring the harvest/till synthetic-order pattern; or, if product semantics cannot be supplied, make **every** spraying booking refuse with `ENABLING_TOOL_REQUIRED: 'spray_field'` and document it as capacity-only. Update the tool description at `:892-893` to match the implemented behavior.

**Positive regression.** Book `service:'spraying'` with a crop-protection product and positive rate: assert chemical inventory decreased, `field.sprayApplications` incremented, and a `crop_protection` ledger debit posted; no own-machine hours consumed.

**Negative regression.** With no product/rate supplied, the tool returns a specific rejection and leaves inventory, field and ledger unchanged; `spray_field` remains the enabled next tool.

### FB-SP-04 — Leased sprayer is sellable/auctionable and contributes zero NAV; lease guard never fires
**Severity: High** (economically exploitable + materially misleading).

**Evidence.** `tools/registry/machinery.ts#lease_machine.invoke:785-811` builds the stored machine with `purchaseCostCents: 0`, `resaleValueCents: 0`, `fullConditionValueCents: 0`, and **does not write `leased: true`, `leaseExpiryYearIndex` or `leaseExpiryDay` onto the machine** — those appear only in the response `data` (`:820-835`). `tools/registry/machinery-auction.ts#list_machine_auction:44-50` guards on `machine.leased === true`, which is therefore never true for a leased machine; `sell_machine` has no leased guard at all (`tools/registry/machinery.ts:517-631`). No Night system repossesses at expiry (grep finds no other `leased: true` writer). `scoring.ts:461-462` sums `resaleValueCents`, so the leased asset is worth 0 in NAV.

**Fix.** `src/farmbench/tools/registry/machinery.ts:785-811` — stamp `leased: true`, `leaseExpiryYearIndex`, `leaseExpiryDay` on the stored machine; add a Night pass in `src/farmbench/engine/machinery-system.ts` that removes/repossesses machines whose lease expiry has passed; add a `LEASED_MACHINE` guard to `sell_machine.invoke` (`:517`) mirroring the auction guard; decide and document whether a lease buyout writes `purchaseCostCents`.

**Positive regression.** After `lease_machine(equipmentId:'sprayer_self_propelled')`, `list_machine_auction` and `sell_machine` both return `LEASED_MACHINE`; after expiry Night, the machine is absent from `machinery.machines`.

**Negative regression.** A purchased sprayer still lists, auctions and sells normally with engine-derived proceeds and no `LEASED_MACHINE` code.

---

## Medium

### FB-SP-05 — `SPRAYER_UNCALIBRATED` notice has no enabling tool and is deprioritized/droppable
**Evidence.** `engine/machinery-system.ts:679-688` emits `SPRAYER_UNCALIBRATED` with a message quoting both percentages, but `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:1495-1547` has no entry for it (nor for `FUEL_RESERVE_LOW`, `MACHINE_COLD_EXPOSURE`, `MACHINE_DELIVERED`, `REPAIR_COMPLETED`, `PLANTER_UNCALIBRATED`, `TYRES_UNCALIBRATED`). `engine/observe-views.ts:2212-2236` sorts actionable notices first and drops passive ones under the cap, so the recovery hint may never reach the agent. **Fix.** add `SPRAYER_UNCALIBRATED: 'calibrate_equipment'`, `FUEL_RESERVE_LOW: 'refuel'`, `MACHINE_COLD_EXPOSURE: 'lay_up_machine'`, `MACHINE_BREAKDOWN: 'repair_machine'` (already present) and sibling codes to `NOTICE_TOOL_BY_CODE`. **Positive regression.** an overdue sprayer notice appears in `buildObservation().notices` with `enablingTool === 'calibrate_equipment'` and survives the 200-notice cap; **negative:** a calibrated sprayer emits no such notice, and all mapped codes still resolve through `isRegisteredToolReference`.

### FB-SP-06 — 500 km service interval is unwired in `standard`
**Evidence.** `engine/machinery.ts#machineServiceOverdue:405-408` checks hours only; `MACHINE_SERVICE_DISTANCE_KM = 500` (`:338`) has no callers; `recordMachineDistanceKm` (`:1375-1390`) and `applyMachineOdometer` (`engine/machinery-system.ts:973-988`) are `realism_v1`-only; `get_machinery_status` exposes only hours (`tools/registry/machinery.ts:245-248`). **Fix.** in `machineServiceOverdue`, OR in `odometerKm >= MACHINE_SERVICE_DISTANCE_KM - (lastServiceOdometerKm ?? 0)`; stamp `lastServiceOdometerKm` in `runScheduledMaintenance`; expose `odometerKm` and `dueInKm` in `get_machinery_status`; wire `DUE_SERVICE` alerts to either trigger. **Positive regression.** a sprayer at 99 hours but 510 km since last service reports due and `schedule_maintenance` clears both; **negative:** at 99 hours / 100 km it is not due and no service notice fires.

### FB-SP-07 — Yard repair's skill ≥ 0.5 / 4 crew-hours gate is skipped when `workerId` is omitted
**Evidence.** `tools/registry/machinery-repair.ts:84-116` only evaluates `found.skill < 0.5` when a named non-owner worker is supplied; `:200-216` only calls `updateWorkerDay(..., 4 hours)` when `worker !== undefined`. With empty `workerId`, yard repairs consume parts and half cash but no skill check and no labour hours. **Fix.** at `:84-116`, require a qualified worker for `vendor === 'yard'` (default to the owner with an owner-fatigue/injury gate consistent with `operatorQualifiedForOperation`), and at `:203-216` always accrue `REPAIR_YARD_LABOUR_HOURS` for the resolved worker. **Positive regression.** yard repair with a 0.4-skill hand → `INSUFFICIENT_SKILL`, state unchanged; with a 0.6 hand → 4 hours accrued and pay posted. **Negative:** dealer repair remains skill-independent, and a full-condition machine still returns `MACHINE_AT_FULL_CONDITION`.

### FB-SP-08 — Schema/handler argument drift for `spray_field` rate and acquisition options
**Evidence.** `tools/registry.ts#REQUIRED_TOOL_ARGS.spray_field:267-271` advertises `rateLPerAc`, but `tools/registry-work-orders.ts:924-936` reads only `rateLPerAcre | rate_l_ac | rate`; sending `rateLPerAc` alone yields `VALIDATION_ERROR`. `buy_machine`/`lease_machine` descriptions promise factory options (`tools/registry/machinery.ts:313-314, 688`), but `tools/input-schema-fallbacks.json#tools.buy_machine/lease_machine` has no `options`/`optionIds`/`option_ids` key, so a provider caller cannot express them (the handlers read them at `:141, 713`). **Fix.** add `rateLPerAc` to the handler's rate alias list; regenerate `input-schema-fallbacks.json` from the handler arg surface to include `options`, `optionIds`, `option_ids` for `buy_machine`/`lease_machine`. **Positive regression.** schema-export parity check: every `REQUIRED_TOOL_ARGS` alias and every handler-read key is accepted by `validateToolArgs` and produces the intended mutation. **Negative:** a truly unknown key is still rejected by the closed schema and no handler silently defaults.

### FB-SP-09 — Cold-exposure loss bypasses the canonical resale write
**Evidence.** `engine/machinery-system.ts:1107-1118` writes `resaleValueCents = round(fullConditionValueCents(machine) * condition / 100)` directly, while every other condition writer routes through `engine/machinery.ts#withRecomputedResale:286-298` → `#realisticResaleValueCents:305-315` (hours/age depreciation + 0.75 haircut). After a cold snap the carried resale can exceed the quoted sale value, so NAV and sale settle on different bases. **Fix.** replace the manual write with `withRecomputedResale(machine, condition)` and keep only `coldStartRiskPct`/exposure counters as extra fields. **Positive regression.** after one freezing night, `resaleValueCents === realisticResaleValueCents(machine, condition)` and NAV bucket moves by exactly that amount. **Negative:** a laid-up sprayer has unchanged condition/resale and no exposure notice.

---

## Low

### FB-SP-10 — Lay-up does not model draining/protecting the spray system
**Evidence.** `tools/registry/machinery-logistics.ts#layUpToolEntry:705-810` and `engine/machinery-system.ts#applyMachineLayUp:990-1057` stamp `laidUp` and post 8,500¢ but write no sprayer-specific seam (no drained tank, no chemical segregation flag; grep finds no machine-lay-up drain symbol). The documented "including draining and protecting the spray system" is therefore only a boolean protective effect against cold exposure. **Fix.** add a `sprayerLayUp` seam (`tankDrained`, `chemicalSegregated`, `layUpYearIndex`) written by `lay_up_machine`/`applyMachineLayUp` and asserted by `assertStateInvariants`, or amend the documented claim to match the boolean. **Positive regression.** a laid-up sprayer reports `tankDrained: true` and cannot spray until `configure_machine`/`refuel` clears it; **negative:** a non-sprayer lay-up leaves the seam absent and standard hashes unchanged.

### FB-SP-11 — Bee-hazard / strict label blocking is not reachable from the provider schema
**Evidence.** `tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS:240-241` refuses only `PHI`, `REI`, `PLANT_BACK`, `BUFFER` in standard; `POLLINATOR` is a priced violation/efficiency cut. Strict mode that adds `POLLINATOR`/`MAX_RATE`/`RUP_UNCERTIFIED` exists (`:248-265, 373`) but `strict`/`strictLabelMode` are absent from `tools/input-schema-fallbacks.json#tools.spray_field`, and `sprayLegalContextWithBuffer` only reads them from tool args (`tools/work-order-planning.ts:319, 338`). **Fix.** add `strict`/`strictLabelMode` to the `spray_field` fallback schema and expose strict mode in the tool description; decide whether standard should hard-block bee hazard or continue pricing it and document that explicitly. **Positive regression.** with `strict: true`, a flowering field with foraging colonies and no pollinator notice returns `LABEL_VIOLATION` and consumes no chemical; **negative:** standard mode books the same order, records the violation and applies the 0.9 efficacy cut.
