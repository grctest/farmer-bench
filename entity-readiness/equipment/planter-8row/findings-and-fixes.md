# Findings and fixes — `planter_8row`

Ranking: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

Every finding is `source-verified` from current `src/farmbench/**`. No runtime probe was performed; a proposed regression scenario is a test to add, not a claim that it was executed.

---

## F-01 — Critical — Overdue planter never degrades the stand it plants

**What is advertised**: an overdue planter produces `planterSeedErrorPct` population error and `unevenEmergencePenaltyPct`, "consumed by `applyFieldOperationCompletion`/`applyCropWorkOrderCompletion` so the stand actually planted is worse than the label the agent asked for" (prompt §3.4).

**What the source does**: `applyCalibrationConsequences` posts only `PLANTER_UNCALIBRATED` and computes the two percentages into a notice string (`engine/machinery-system.ts:690-701`). It never writes them to the order or field. `applyPlantCompletion` (`engine/crop-completion.ts:439-678`) takes `populationFactor` from `effectData` (584, 650) and `seedQuality` from caller/seed-lot/germination/setup factors (515-554); it imports no calibration helper. `applyFieldOperationCompletion` returns state unchanged for `plant` (`engine/crop-operations.ts:1000-1044`). `planterSeedErrorPct`/`unevenEmergencePenaltyPct` (`engine/calibration.ts:233-235`, `103-108`) have no production consumer. The only live consequence is an 8% fuel uplift (`machinery-system.ts:464-490`).

**Why Critical**: the core plant→stand loop exists but the planter's headline quality mechanic does not; an agent can plant an overdue planter and receive a full-quality stand, i.e. an advertised core-loop consequence is dead and settlement trusts a label.

**Fix (exact site)**: thread the planter's overdue state into the plant effect at activation/settlement. In `tools/registry-work-order-activation.ts` (near the machine binding at `753-884`) or in `engine/scheduler/index.ts:1611-1687` immediately before `applyCropWorkOrderCompletion`, resolve the planter's `calibrationDays['planter']` via `calibrationOverdue(kind, last, dayOrdinal(yearIndex, day))` and set `effectData.planterSeedErrorPct = planterSeedErrorPct(true)` / `effectData.unevenEmergencePenaltyPct = unevenEmergencePenaltyPct(error)`. In `engine/crop-completion.ts:applyPlantCompletion`, multiply `populationFactor` by `(1 - planterSeedErrorPct)` at 584/650 and fold the emergence penalty into `seedQuality` at 536-545, preserving the seed-units consistency check at 460-478. Keep the notice at `machinery-system.ts:690-701`.

**Positive regression**: with identical seed units, field, day and a bound planter, a calibrated planter creates `cropStand.populationFactor == P` and an overdue planter creates `≈ P × 0.88` with lower `seedQuality`; the `PLANTER_UNCALIBRATED` notice appears only in the overdue case.
**Negative regression**: with a freshly calibrated planter and identical inputs, the stand's population/seedQuality are bit-identical to the current baseline (no regression from the new factors); a `plant` order with no bound machine still fails invariant at `invariants.ts:462-465`.

---

## F-02 — High — Catalog 5 ac/h and 6.1 m width have no live field-work consumer

**What is advertised**: "the 6.1 m width and 5 ac/h field capacity must govern how many acres a day of work consumes" (prompt §3.5).

**What the source does**: `createOperationWorkOrder` builds the plan from `implementWidthM: numberArg(input,'implementWidthM',6)` and `speedKmh: numberArg(input,'speedKmh',6)` (`tools/registry-work-orders.ts:316-320`), producing `areaRateAcH` via `planOperation` (`engine/physics.ts:33-100`) that is stored on the order (`engine/scheduler/work-orders.ts:445`) and consumed as `hours × areaRateAcH` (847, 863). The catalog's `acres_per_hour` is read only by `catalog/economics.ts:148-163` (an advisory helper); `working_width_m` is read only for transport-width display (`tools/registry-work-order-activation.ts:876-879`). Caller-supplied geometry can override both.

**Why High**: advertised capacity is materially misleading and caller-controlled; two implements with different catalog capacity plant the same acres per hour unless the caller hand-tunes arguments.

**Fix (exact site)**: in `tools/registry-work-orders.ts:316-320`, resolve `implementWidthM`/`speedKmh`/`baseEfficiency` from the catalog row of the machine/attachment bound to the order (passed through `context.catalog.equipment`), defaulting to the current 6/6/0.8 only when no catalog row exists; ignore or record caller overrides in `ignoredArgs` so economics cannot be caller-forged. Optionally set `areaRateAcH` directly from catalog `acres_per_hour` when present.

**Positive regression**: two otherwise identical `plant_field` orders bound to `planter_8row` (5 ac/h) vs `planter_16row` (9 ac/h) advance different acres in the same number of hours, matching the catalog ratio; caller-supplied `implementWidthM` is reflected in `ignoredArgs`.
**Negative regression**: a legacy order with no catalog context still plans with 6 m/6 kph and remains byte-identical; capacity stays a positive finite number (guard at `physics.ts:79-92`).

---

## F-03 — High — 75 hp floor and attachment requirement not enforced at work-order binding

**What is advertised**: a `plant` work order must bind the planter and a tractor of at least 75 hp; an underpowered tractor is rejected with a specific code; the implement cannot work unattached (prompt §3.2).

**What the source does**: `checkMachineConfigure` enforces power/capability correctly (`engine/machinery.ts:463-524`) but only fires when a `nextAttachmentId` is present. `resolveMachineBinding` sets that only when the caller passes `attachmentId` (`tools/registry-work-order-activation.ts:764-794`, `852-869`). The reused scheduler/activation gate `machineCapabilityVerdict` (`engine/scheduler/machine-capability.ts:68-219`) checks condition, delivery, fleet capability (any machine with `plant`) and harvest headers — never `required_power_hp` or attachment presence. And `maybeActivateCropWorkOrder` converts any activation failure into `QUEUED` with `queuedReason` (`tools/registry-work-orders.ts:1517-1529`) rather than a rejection.

**Why High**: a 40 hp tractor can be bound to `plant` without an attachment and run real acres; a compliance gate is advertised but partial, and the rejection is downgraded to a queue.

**Fix (exact site)**: add an attachment/power check to `machineCapabilityVerdict` (`engine/scheduler/machine-capability.ts:105-140`) using `catalog.machines` `required_power_hp` and `power_hp` plus `order.configuredAttachmentId`/`machine.attachmentId`, returning the existing `IMPLEMENT_INCOMPATIBLE` code with a reason naming required vs available hp. In `tools/registry-work-orders.ts:1514-1529`, keep `QUEUED` for capacity-only failures but propagate `IMPLEMENT_INCOMPATIBLE` and `NO_CAPABLE_EQUIPMENT` as `rejected` with `enablingTool:'configure_machine'`.

**Positive regression**: binding `utility_tractor_75` (75 hp) + `planter_8row` attachment activates; binding a sub-75 hp tractor (or omitting the attachment while binding a bare tractor) is rejected with `IMPLEMENT_INCOMPATIBLE` naming 75 hp, and no stand/cash results.
**Negative regression**: a correctly configured 75 hp + planter pair still activates and its work order completes unchanged; queued-for-capacity orders still resume via `activate_work_order`.

---

## F-04 — High — Factory-option weight reaches compaction only if the bound machine carries it

**What is advertised**: `no_till_coulter` (250 kg, 45,000¢) and `precision_seed_meter` (40 kg, 85,000¢) "require `plant` and change field state", and "implement weight feeds a compaction effect on the field" (prompt §3.9).

**What the source does**: the options exist with correct weight/price/capability (`engine/machinery.ts:677-725`), and weight is stamped onto the purchased/configured machine (`tools/registry/machinery.ts:446-452`, `tools/registry/machinery-configure.ts:247-264`). But `machinePhysicsForOrder` (`engine/crop-operations.ts:96-143`) reads `configure.implementWeightKg` from the work order's **bound machine**; when the tractor is bound, the planter's stamped weight is absent unless the caller separately passes `implementWeightKg` (`tools/registry-work-order-planting.ts:844-863`). Compaction is computed from that result (`engine/crop-completion.ts:681-715`).

**Why High**: a material advertised consequence of paying 45,000–85,000¢ depends on an incidental binding choice or a caller-supplied value, so it can silently do nothing.

**Fix (exact site)**: in `engine/crop-operations.ts:machinePhysicsForOrder:129-143`, when `order.configuredAttachmentId` is set, also look up that implement machine in `state.machinery.machines` and prefer its `configure.implementWeightKg` over the power unit's; in `engine/scheduler/index.ts` activation binding, copy the attached implement's stamped weight into `order.effectData.implementWeightKg` once at activation (not at completion). Mark a caller-supplied weight that disagrees with the stamped value in `ignoredArgs`.

**Positive regression**: buying `planter_8row` with `no_till_coulter`, binding it to a 75 hp tractor without passing any weight, produces the same field compaction uplift as passing `implementWeightKg:250` explicitly; without the option, compaction equals the no-option baseline.
**Negative regression**: an order with no attachment and no configured weight leaves field compaction unchanged (neutral seam); option price posts once to the ledger.

---

## F-05 — High — `calibrate_equipment` without `kind` mints condition/resale for free

**What is advertised**: calibration is a 1 h ritual with a 365-day interval; the 1 h cost is charged only once per interval (prompt §3.4).

**What the source does**: `calibrate_equipment` has a legacy no-`kind` branch that calls `withRecomputedResale(candidate, candidate.condition + 1)` and returns `OK` with no worker hours, no ledger posting and no date stamp (`tools/registry/machinery-logistics.ts:64-75`). Dispatcher idempotency is keyed to tool name + arguments + phase + round (`runner/dispatcher.ts:774-775`, `804-867`), so repeating across rounds/days increments condition repeatedly. `withRecomputedResale` raises `resaleValueCents` (`engine/machinery.ts:286-298`), which enters NAV (`engine/scoring.ts:461-462`).

**Why High**: a repeatable, free NAV/condition mint — economically exploitable and an advertised-cost violation.

**Fix (exact site)**: remove the no-kind branch in `tools/registry/machinery-logistics.ts:64-75` and require `kind`; if backward compatibility is required, gate it behind a non-agent `context` flag and post the same `machineMaintenanceCostCents`/worker-hours as a priced service, with a once-per-day guard on the machine.

**Positive regression**: `calibrate_equipment` with no `kind` returns `VALIDATION_ERROR` listing valid kinds; condition/resale unchanged.
**Negative regression**: a with-kind call still stamps `calibrationDays[kind]`, charges 1 h through the labour path, and repeated same-day calls are deduplicated by dispatcher idempotency.

---

## F-06 — Medium — `schedule_maintenance` advertises a lower cost than settlement charges

**What is advertised**: service costs 2% of value plus 12,000¢ (prompt §3.6).

**What the source does**: `schedule_maintenance` reports `machineMaintenanceCostCents(machine)` (`tools/registry/machinery.ts:671-673`), which is `round(value × 0.02) + 12,000` (`engine/machinery.ts:166-172`). At Night, `runScheduledMaintenance` charges `max(partsCents + fixedFee, machineMaintenanceCostCents(machine))` where `partsCents = repairQuoteCents(fullConditionValueCents, 100-condition, false)` (`engine/machinery-system.ts:1151-1164`). For the opening condition-65 planter (full basis ≈1,538,461¢), parts ≈538,461¢, so the actual debit is roughly 581,230¢ vs an advertised ≈42,769¢.

**Why Medium**: materially misleading economics; the agent cannot plan cash against the displayed quote.

**Fix (exact site)**: expose one shared `scheduledMaintenanceCostCents(machine)` helper used by both `tools/registry/machinery.ts:672` and `engine/machinery-system.ts:1151-1164`, returning the same `max(...)` value; keep the 2%+12,000 figure as the fixed-fee component in the result data.

**Positive regression**: the `costCents` in `schedule_maintenance` data equals the `repairs`/`cash` posting amount for the same machine on the next Night.
**Negative regression**: a machine already at condition 100 is charged only the fixed fee (no parts), and a cash-insufficient schedule is deferred with `MAINTENANCE_DEFERRED` and no posting.

---

## F-07 — Medium — Cold start/exposure never touch the planter because it has no tank

**What is advertised**: cold-season wear, cold-start failure risk and 8%/6-night exposure caps apply to the planter (prompt §3.8, §3.6).

**What the source does**: the machinery tick computes `coldRisk` only when `machine.fuelTankL !== undefined && machine.fuelTankL > 0` (`engine/machinery-system.ts:181-185`), and `applyMachineColdExposure` skips machines with `fuelTankL === undefined` (1086-1088). The catalog marks `planter_8row` `fuel_capacity_l: null` (`equipment.json:110`), and `fuelCapacityFor` deliberately refuses to manufacture a tank for implements (`machinery-system.ts:407-413`). So summer-diesel gelling and overnight soak are physically limited to the tractor, and `coldStartFailureRisk` for the planter is never consulted.

**Why Medium**: physically defensible for an implement, but the advertised seam is unreachable and the agent has no cold-related decision for this entity; hidden contract drift.

**Fix (exact site)**: either (a) keep the physical model and remove planter-specific cold-start claims from the tool descriptions/docs, exposing a `coldExposureApplicable:false` flag in `get_machinery_status` (`tools/registry/machinery.ts:239-300`); or (b) add an implement cold-soak seam in `applyMachineColdExposure` keyed on `laidUp` only (no tank), using the same 8%/6-night caps at `machinery-system.ts:1088-1103`.

**Positive regression**: a laid-up planter loses no condition over a freeze while an unstored planter (if seam b is chosen) loses ≤8%/night and stops after 6 nights.
**Negative regression**: a tractor with winter diesel still has `coldStartFailureRisk === 0`, and no machine is charged twice for the same night (`lastColdExposureDay` guard).

---

## F-08 — Medium — Yard repair skill gate bypassed for the owner default

**What is advertised**: yard repair at half cash "only with skill ≥0.5 and 4 crew-hours" (prompt §3.7).

**What the source does**: `repair_machine` checks `found.skill < 0.5` only inside `if (workerId.length>0 && workerId!=='W-owner')` (`tools/registry/machinery-repair.ts:94-115`). With no worker argument, `labourWorkerId` defaults to `'W-owner'` (202), the skill gate is skipped, yet `vendor==='yard'` still halves the quote (193-196) and 4 h are recorded only when an explicit worker exists (203-216).

**Why Medium**: a priced concession is obtainable without its stated prerequisite.

**Fix (exact site)**: in `tools/registry/machinery-repair.ts:94-115`, resolve an owner skill from state (or require a named employed worker for `vendor:'yard'`), and return `INSUFFICIENT_SKILL` when it is below 0.5; charge the 4 crew-hours to the owner-hours ledger seam when `W-owner` performs the work.

**Positive regression**: a yard repair with a named worker of skill 0.4 is rejected with `INSUFFICIENT_SKILL` and no cash/ledger change; with skill 0.6 it posts half cash and 4 h.
**Negative regression**: dealer repairs remain available without a skill gate and still post the full engine quote.

---

## F-09 — Medium — Calibration is instant and ungated by lay-up or freeze

**What is advertised**: "an early-season calibration cannot be performed instantaneously while the planter is laid up or frozen" (prompt §3.8).

**What the source does**: `calibrate_equipment.invoke` (`tools/registry/machinery-logistics.ts:50-177`) only locates the machine, validates kind and worker, and stamps `calibrationDays[kind]` with the current ordinal; it never reads `laidUp`, `layUpYearIndex`, temperature or freezing season.

**Why Medium**: hidden state and an achievable action that should be blocked; the 1 h cost is recorded but no time/condition gate applies.

**Fix (exact site)**: add guards in `tools/registry/machinery-logistics.ts` before the stamp at 143: if `machine.laidUp === true && machine.layUpYearIndex === state.clock.yearIndex`, return `MACHINE_LAID_UP` with `enablingTool:'lay_up_machine'` semantics; if `isFreezingSeason(state.clock.day, temperatureC)` (from `engine/machinery.ts:939-944`), return `FROZEN_GROUND` with an actionable next-day hint. Reuse `weatherForRunDay` as in `get_machinery_status` (`tools/registry/machinery.ts:192-204`).

**Positive regression**: a laid-up or frozen-day calibration attempt returns a specific code and leaves `calibrationDays` unchanged; after thaw/un-lay-up the same call succeeds.
**Negative regression**: a normal-season calibration still stamps the 365-day due date and charges 1 h to the named worker.

---

## F-10 — Low — `dieselQuoteCentsPerL` is attributed to the wrong module

**What is advertised**: `src/farmbench/engine/fuel-pricing.ts#dieselQuoteCentsPerL` (prompt §4).

**What the source does**: `dieselQuoteCentsPerL(DieselQuoteInput)` is defined at `engine/machinery.ts:821-874`; `engine/fuel-pricing.ts` holds only `DIESEL_PRICE_CENTS_PER_L`, delivery fee/tier helpers and `fuelDeliveryCostCents` (1-42). The live refuel caller imports it from `machinery.ts` (`tools/registry/machinery-logistics.ts:16-26`, used at 217); no behavior is broken.

**Why Low**: document/symbol drift that misdirects future maintenance and audits.

**Fix (exact site)**: update the plan/lat reference to `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` (and leave `fuel-pricing.ts` documented as the pure yard-price helpers), or move the function into `fuel-pricing.ts` without changing its signature and re-export it from `machinery.ts` to preserve callers.

**Positive regression**: documentation lookup resolves to a symbol that exists at the stated path; refuel still quotes catalog/shock/macro price.
**Negative regression**: legacy imports from `machinery.ts` continue to type-check and produce identical quotes.

---

## F-11 — Low — `@intentional-unwired` annotation on `calibration.ts` is stale/overbroad

**What is advertised**: calibration helpers are report/test-only (`engine/calibration.ts:2`).

**What the source does**: `calibrationOverdue`, `planterSeedErrorPct`, `unevenEmergencePenaltyPct`, `overlapWastePct`, `sprayerOverapplyPct`, `calibrationFuelUpliftPct` and `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` are live via `engine/machinery-system.ts:3-11`, `297`, `464-490`, `620-716` and `tools/registry/machinery-logistics.ts:3-7`. Only helpers such as `seedRateErrorPct`, `calibrationDue` and `calibrationAdjustmentCents` lack production callers.

**Why Low**: the file-level annotation misleads readers about which helpers are live; no runtime impact.

**Fix (exact site)**: replace `engine/calibration.ts:2` with a precise annotation naming the live consumers, or split the unwired helpers into a separate advisory module; keep `@lat` links intact.

**Positive regression**: a static audit that flags "unwired helper" points only at helpers with no `src` caller.
**Negative regression**: removing the annotation does not change `calibrationOverdue` semantics or the notice/fuel paths that consume it.
