# Findings and fixes — Planter (16-row)

Ranking: **Critical** core-loop blocker, state corruption, harness crash or money mint; **High** advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** partial mechanic, hidden state or material agent friction; **Low** localized schema/document/helper drift.

All findings are **source-verified** (current `src/`), not runtime-probed. Counts: **Critical 2 / High 3 / Medium 6 / Low 2**.

---

## P16-01 — Critical: overdue planter calibration is a notice, not a production consequence

`applyCalibrationConsequences` computes `planterSeedErrorPct(true)` and `unevenEmergencePenaltyPct(errorPct)` but only interpolates them into a `PLANTER_UNCALIBRATED` notice string (`src/farmbench/engine/machinery-system.ts:690-702`). Neither helper is referenced by `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts:438-678`) or `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts:1000-1317`). The stand uses only caller-derived `effectData.populationFactor` (`crop-completion.ts:650`). An overdue planter therefore plants the same stand as a fresh one; the larger error across more acres is never penalised. This is the advertised core of stages 4 and 9.

**Fix:** add a `planterCalibration` input to `applyPlantCompletion` in `src/farmbench/engine/crop-completion.ts`, sourced from `state.machinery.machines[order.machineId].calibrationDays.planter` via `calibrationOverdue(kind, ordinal, now)`, and multiply `populationFactor` by `1 - planterSeedErrorPct(overdue)` and `yieldPotentialPerAcre` by `1 - unevenEmergencePenaltyPct(planterSeedErrorPct(overdue))`. Pass the clock ordinal from `applyCropWorkOrderCompletion`. Remove the notice-only branch at `machinery-system.ts:690-702` or keep it as an alert that now mirrors real settlement.

- **Positive regression:** calibrated planter (calibrationDays stamped this year) → stand `populationFactor` equals the seeded `seedUnits`-derived value; overdue planter (no stamp or ordinal ≥ 365) → stand population reduced by 12% and yield potential reduced, with one `PLANTER_UNCALIBRATED` notice.
- **Negative regression:** a `plant` order on an uncalibrated planter must not produce a stand identical to a calibrated one; a sprayer-only overdue debit must not change plant stands; a freshly calibrated planter must post no extra cash debit.

## P16-02 — Critical: catalog 12.2 m / 9 ac/h never governs work rate; rate is caller-controlled

`createOperationWorkOrder` builds `implementWidthM: numberArg(input,'implementWidthM',6)` and `speedKmh: numberArg(input,'speedKmh',6)` with `baseEfficiency: 0.8` (`src/farmbench/tools/registry-work-orders.ts:316-320`). `planOperation` derives `areaRateAcH` from those values (`src/farmbench/engine/physics.ts:66-99`) and `advanceWorkOrder` advances acres as `hours × areaRateAcH` (`src/farmbench/engine/scheduler/work-orders.ts:847,863`). The catalog values `working_width_m: 12.2` and `acres_per_hour: 9` (`src/farmbench/catalog/data/equipment.json:120-122`) are consumed only by a provisioning estimate (`src/farmbench/catalog/economics.ts:148-163`) and transport width (`src/farmbench/tools/registry-work-order-activation.ts:877-879`). A caller can pass any `implementWidthM`, so the T2 implement's capacity advantage and its larger breakdown exposure are not simulated, and economics are caller-controlled.

**Fix:** in `createOperationWorkOrder`, when `operation === 'plant'`, derive `implementWidthM` from the bound machine's catalog `working_width_m` and cap `areaRateAcH` at the catalog `acres_per_hour` (reject or `ignoredArgs` any caller-supplied width/speed that would exceed it). Pass the equipment catalog into the builder (`context.catalog.equipment`).

- **Positive regression:** a 16-row plant order plans 12.2 m width and ≤9 ac/h, completing more acres per day than an 8-row (6.1 m / 5 ac/h) order in the same phase hours.
- **Negative regression:** a caller passing `implementWidthM: 60` or `speedKmh: 100` cannot exceed catalog rate; an 8-row order cannot be granted 16-row capacity by relabeling; an unknown machine leaves the legacy default unchanged.

## P16-03 — High: `calibrate_equipment` with no `kind` grants free, unlimited +1 condition

With no `kind`, the handler calls `withRecomputedResale(candidate, candidate.condition + 1)` with no cost, no cooldown and no worker hours (`src/farmbench/tools/registry/machinery-logistics.ts:64-74`). Repeated calls restore a grounded or worn planter to full condition without a repair quote, parts or downtime, bypassing the entire repair economy (stages 6–7).

**Fix:** remove the no-kind branch in `src/farmbench/tools/registry/machinery-logistics.ts:64-74`; require `kind ∈ CALIBRATION_KINDS` (return `VALIDATION_ERROR` otherwise) and route any condition restoration through `dealerRepairQuoteCents`/`repairMachine` with the existing ledger post.

- **Positive regression:** `calibrate_equipment {machineId, kind:'planter'}` stamps `calibrationDays.planter`, charges 1 worker hour, leaves condition unchanged.
- **Negative regression:** `calibrate_equipment {machineId}` returns a validation rejection; repeated same-day calls cannot raise condition; no cash or NAV changes on a rejected call.

## P16-04 — High: a leased planter never returns and becomes a permanent zero-basis asset

The lease handler appends a machine with `purchaseCostCents: 0`, `resaleValueCents: 0`, `fullConditionValueCents: 0` and condition 100, schedules 12 payments, and reports `leaseExpiryYearIndex/leaseExpiryDay` only in the tool return data (`src/farmbench/tools/registry/machinery.ts:785-837`). Nothing stores expiry on `MachineState` or removes the machine at expiry. `machineryLeaseNight` only clears scheduled payments (`src/farmbench/engine/finance/obligations-night.ts:334-383`). The agent keeps the implement permanently after the term.

**Fix:** stamp `leaseExpiryYearIndex`, `leaseExpiryDay` and `leased: true` on the machine in `src/farmbench/tools/registry/machinery.ts:785-811`, and add a Night lease-return pass in `src/farmbench/engine/machinery-system.ts` (called from the Night block at `:301-314`) that removes machines whose expiry ordinal has passed and emits a `MACHINE_LEASE_RETURNED` notice.

- **Positive regression:** after 12 payments the leased planter is removed from `machinery.machines` and stops appearing in capacity/NAV; `scoreFarmRun` machinery bucket drops accordingly.
- **Negative regression:** no `sell_machine` call is required to remove a leased unit; a leased unit that is still within term cannot be sold for a positive book value; months 2–12 still post exactly once each.

## P16-05 — High: the advertised T2 qualification gate does not exist

`buy_machine` checks only catalog existence, used availability, options, duplicate id, financing limit and cash (`src/farmbench/tools/registry/machinery.ts:315-424`); `lease_machine` does the same (`:690-740`). The catalog `tier` field is used only for lead-time fallback (`src/farmbench/engine/machinery.ts:363`). No qualification, certification or owner-tier predicate gates acquisition. The prompt's stage-1 gate "admits the agent only when qualified" is dead.

**Fix:** add a `machineTierAllowedFor(state, tier)` predicate in `src/farmbench/engine/equipment-acquisition.ts` that checks a persisted operator/machinery certification seam, and call it in both acquisition handlers before the cash check; return `TIER_NOT_QUALIFIED` with `enablingTool` naming the certification tool.

- **Positive regression:** a qualified agent buys/leases `planter_16row` and the machine appears in the fleet; an unqualified agent receives `TIER_NOT_QUALIFIED` and cash is unchanged.
- **Negative regression:** no `buy_machine` path can acquire a T2 implement with no qualification stamp; the gate does not reject T1 `planter_8row` purchases for the same agent.

## P16-06 — Medium: `precision_seed_meter` is a weight/price line, not a seeding-quality option

`MACHINE_FACTORY_OPTIONS` declares `precision_seed_meter` as requiring `plant`, 40 kg, 85,000¢ (`src/farmbench/engine/machinery.ts:686-692`), and acquisition stamps only `configure.implementWeightKg` (`src/farmbench/tools/registry/machinery.ts:446-452`). Stand establishment uses `plateMeterEstablishmentFactor(crop, effectData.seedPlateId, effectData.meterSetting)` from caller arguments (`src/farmbench/engine/crop-completion.ts:549-554`), never the installed option. Paying 85,000¢ does not improve singulation or emergence.

**Fix:** include `precision_seed_meter` in the machine's configured option set and have `applyPlantCompletion` apply `plateMeterEstablishmentFactor` with the installed meter when no caller plate overrides it; echo caller overrides in `ignoredArgs` where state should win.

- **Positive regression:** installing the meter raises stand establishment on a correctly seeded field relative to a bare planter at the same population.
- **Negative regression:** a planter without the meter does not receive the bonus; a caller-supplied wrong plate still incurs the mismatch penalty.

## P16-07 — Medium: cold-start and cold-exposure mechanics exclude the tractor-drawn planter

`applyMachineColdExposure` skips machines with `fuelTankL === undefined` (`src/farmbench/engine/machinery-system.ts:1087`), and cold start risk is folded into breakdown probability only when `machine.fuelTankL !== undefined` or `calibrationDays !== undefined` (`:182-188`). `planter_16row` has `fuel_capacity_l: null` (`src/farmbench/catalog/data/equipment.json:137`). The 0.25 summer-diesel failure, 8%/night cap and 6-night cap therefore never touch this implement; laying it up protects nothing.

**Fix:** decouple cold exposure from the fuel regime in `src/farmbench/engine/machinery-system.ts:1086-1119` — gate on an implement-level `coldExposed` seam (or all machines not `laidUp`) while keeping the existing 8%/night and 6-night caps; keep fuel-waxing risk specific to machines with a tank.

- **Positive regression:** an unlaid planter in a hard freeze loses at most 8% condition per night and stops after 6 nights; a laid-up planter loses none.
- **Negative regression:** a laid-up planter has `coldExposureCount` unchanged; summer-fuel risk does not apply to a planter with no fuel tank.

## P16-08 — Medium: seed is consumed before the order is known to run

`consumeSeedInventoryForPlantOrder` runs at `src/farmbench/tools/registry-work-order-planting.ts:1049-1057`, before `maybeActivateCropWorkOrder(..., { requireRunnable: true })` at `:1059-1061`. A `QUEUED` result keeps the state with seed already deducted; a queued order can sit until carry-over resumes or auto-cancels. The earlier crops-only audit preserves the historical ID for this blocker (historical evidence only).

**Fix:** move seed consumption after `maybeActivateCropWorkOrder` returns a bound/active result, or make consumption conditional on `isBoundWorkOrder(result)` and release the consumed lot on a `QUEUED` outcome.

- **Positive regression:** an immediately runnable plant order consumes seed once; a `QUEUED` order consumes no seed until activation.
- **Negative regression:** an auto-cancelled queued order restores seed inventory; a rejected order never creates a stand or cash movement.

## P16-09 — Medium: caller-supplied implement weight overrides stamped option weight, and a bare planter has no weight

`effectData.implementWeightKg` wins over the machine configure fallback (`src/farmbench/engine/crop-completion.ts:685-693`), and the caller can set it at order creation (`src/farmbench/tools/registry-work-order-planting.ts:844-848,908`). The catalog has no base implement weight, so a bare 16-row planter contributes 0 to `compactionUplift` (`src/farmbench/engine/soil-grading.ts:101-105`); even 250 kg of coulter yields only ~0.0004–0.0013 uplift. The "heavier implement weight feeds compaction on every acre" claim is therefore both caller-defeatable and near-cosmetic.

**Fix:** in `src/farmbench/engine/crop-completion.ts:683-693`, prefer the machine's stamped `configure.implementWeightKg` and treat caller values as advisory (`ignoredArgs`); add a catalog-derived base weight for `planter_16row` and calibrate `compactionUplift` weight term so heavy options produce a material effect.

- **Positive regression:** a planter with both heavy options leaves higher field compaction than a bare planter on identical wet ground.
- **Negative regression:** passing `implementWeightKg: 0` on an optioned planter cannot erase the stamped weight; a no-till coulter alone still raises compaction measurably.

## P16-10 — Medium: shared capability gate does not verify plant capability on the bound implement

`machineCapabilityVerdict` checks the bound implement's capabilities only for `spray` and `harvest` (`src/farmbench/engine/scheduler/machine-capability.ts:122-140`); for other operations it only checks that the fleet contains any capable machine (`:107-118`). A non-planter machine can therefore satisfy the activation/scheduler gate for a `plant` order as long as some planter exists in the fleet.

**Fix:** extend the bound-implement capability check at `src/farmbench/engine/scheduler/machine-capability.ts:122-140` to all operations (including `plant`) when the machine has an `equipmentId`, returning `IMPLEMENT_INCOMPATIBLE` with the operation and machineId.

- **Positive regression:** a `plant` order bound to a planter-equipped tractor activates; a tractor with no plant-capable implement is refused.
- **Negative regression:** removing the only planter from the fleet makes the plant order fail with `NO_CAPABLE_EQUIPMENT`; the fix does not affect spray/harvest gate behaviour.

## P16-11 — Medium: `PLANTER_UNCALIBRATED` notice names no enabling tool

`NOTICE_TOOL_BY_CODE` maps comparable notices to next steps (e.g. `MACHINE_BREAKDOWN → repair_machine`, `DUE_SERVICE → schedule_maintenance`) but has no `PLANTER_UNCALIBRATED` entry (`src/farmbench/engine/observe-alerts.ts:1495-1547`), so `noticeEnablingTool` (`:1550-1556`) returns undefined for the planter's overdue alert.

**Fix:** add `PLANTER_UNCALIBRATED: 'calibrate_equipment'` to `NOTICE_TOOL_BY_CODE` in `src/farmbench/engine/observe-alerts.ts`, keeping the code registered via `installRegisteredToolNames`.

- **Positive regression:** an overdue planter alert exposes `enablingTool: 'calibrate_equipment'` in `buildObservation`.
- **Negative regression:** unknown notice codes still return no enabling tool; the mapping is validated by the registered-tool integrity gate.

## P16-12 — Low: `lease_machine` provider schema omits factory-option arguments

The handler parses `options`/`optionIds`/`option_ids` (`src/farmbench/tools/registry/machinery.ts:713-720`), but the generated provider-facing `inputSchema` for `lease_machine` in `src/farmbench/tools/input-schema-fallbacks.json` does not include those keys (the broad dispatcher validation schema does). An agent reading exported schemas cannot discover leased factory options.

**Fix:** add `options`, `optionIds`, `option_ids` to the `lease_machine` key list in `src/farmbench/tools/input-schema-fallbacks.json` and regenerate `src/farmbench/api-manifest.json`.

- **Positive regression:** `exportToolSchemas()` for `lease_machine` includes all three option aliases; an option-bearing lease call validates and stamps weight.
- **Negative regression:** unknown option ids still fail closed with `VALIDATION_ERROR`; other tool schemas are unchanged.

## P16-13 — Low: scheduled service is opt-in, not automatic at 100 hours

`machineHoursUntilService` is observable (`src/farmbench/engine/observe-alerts.ts:718`, `src/farmbench/tools/registry/machinery.ts:245-246`), but `runScheduledMaintenance` only processes machines with `maintenanceScheduled === true` (`src/farmbench/engine/machinery-system.ts:1141-1143`). A planter can run past its 100-hour service interval indefinitely without an automatic debit; the due state only raises a `DUE_SERVICE` notice mapped to `schedule_maintenance`.

**Fix:** either auto-schedule when `machineServiceOverdue(machine)` is true in the Night pass at `src/farmbench/engine/machinery-system.ts:301-303`, or document the opt-in contract explicitly in `lat.md/machinery-labor.md` and keep the alert threshold observable (both are product decisions; no arbitrary cost change).

- **Positive regression:** a machine crossing 100 hours receives a due notice with `schedule_maintenance` and, if auto-scheduled, one maintenance posting at 2% of value + 12,000¢.
- **Negative regression:** a healthy machine is never serviced or debited; insufficient cash defers service with `MAINTENANCE_DEFERRED` and no partial posting.
