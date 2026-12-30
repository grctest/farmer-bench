# Findings and fixes — planters and seeding

Severity scale: **Critical** = unbounded/bypassable loss or free value; **High** = material economic or gate failure invalidating a required scenario; **Medium** = bounded gap weakening a required consequence; **Low** = observability/edge gap.

All findings are **source-verified** unless stated; no runtime probe was authorized.

## Resolved since prior audit

The prior `prompt_results/consequences/equipment/02-planters-and-seeding/` report was a shallow placeholder (`Not verifiable`, 29 anchor-resolution rows, no numbered findings). There are no prior numbered findings to mark resolved or still-open. This audit supersedes that placeholder verdict.

## F1 — High — Uncalibrated/fouled planter fuel uplift is not applied on the Night tank draw

- **File / symbol:** `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (Night burn, line ~396 `regimeFuelUplift(machine, operatingOrder.operation, clock, operatingOrder.effectData)`), `#regimeFuelUplift`, `#workOrderFuelBurnL` (line ~981, does pass `implementMachine`); `src/farmbench/engine/calibration.ts#UNCALIBRATED_PLANTER_FUEL_UPLIFT_PCT`.
- **Caller chain:** `runTick` Night → `createMachinerySystem` → per-machine burn → `regimeFuelUplift` (no `implement` argument) → `machineFuelBurnL`; `postWorkOrderCosts` skips fuel posting for on-board tanks (`machine.fuelTankL !== undefined`), so the only remaining charge is the tank draw that omits the implement.
- **Before/after state:** opening `planter_8row` has `calibrationDays.planter === undefined`; after planting the tractor `fuelTankL` is drawn at base rate (no +8% uplift) and the planter's calibration stamp is unchanged. `regimeFuelUplift` would return 0.08 only if the implement were passed.
- **Ledger / NAV:** no extra fuel debit/expense is posted from the uncalibrated planter; NAV is not reduced by the documented fuel consequence.
- **Exact fix:** in the Night burn block, resolve the working implement (`workingMachineId(next, operatingOrder, operatingOrder.machineId)` → `state.machinery.machines`) and pass it as the 5th argument to `regimeFuelUplift`; add a unit test that an overdue planter raises `workOrderFuelBurnL` and the Night tank draw by 8%.
- **Negative regression:** `plant_field` (planter uncalibrated, tractor full) then tick Night: assert tank drop includes ×1.08 and cash/fuel expense reflects it; fail if equal to base.
- **Positive regression:** run `calibrate_equipment` `{machineId: planter, kind:'planter'}` then tick Night: assert tank drop equals base without uplift.

## F2 — High — Contaminated seed path has no producer and no caller

- **File / symbol:** `src/farmbench/engine/crop-completion.ts#seedLotExitGate`, `#seedLotContaminationShare`, `#seedLotContaminationKind`; `src/farmbench/engine/state/foundation-seams.ts#SeedLotContaminationKind`; constants `SEED_REMEDIATION_COST_CENTS`, `MAX_SEED_CONTAMINATION_DOCK_PCT`, `SEED_DISPOSAL_COST_CENTS_PER_UNIT`.
- **Caller chain:** `seedLotExitGate` has zero callers in `src/`; `SeedLotState.contamination` is read only by `seedLotEstablishmentFactor` and has no writer anywhere in `src/` (grep verified). `seedLotExitGate` is not called from harvest, sale, or planting completion.
- **Before/after state:** no reachable action can set `InventoryLotState.seedLot.contamination`; N4 "contaminate seed/fertilizer then plant" cannot be triggered.
- **Ledger / NAV:** remediation/disposal/dock costs are never posted; contaminated lots cannot be refused or discounted.
- **Exact fix:** add a real producer (e.g., seed box residue / wet contamination or a tainted seed-lot event) writing `SeedLotState.contamination`; call `seedLotExitGate` from `applyCropWorkOrderCompletion` and from every crop-lot sale/consumption outlet; post `SEED_REMEDIATION_COST_CENTS` / `SEED_DISPOSAL_COST_CENTS_PER_UNIT` through `postLedgerEntry` once-keyed.
- **Negative regression:** write `contamination:{kind:'mold', share:0.4}` on a named lot then `plant_field` and harvest: assert `seedLotExitGate` blocks/docks the lot and posts the remediation/disposal cost.
- **Positive regression:** clean lot harvest and sale: assert `seedLotExitGate` returns clean, no dock, no disposal debit.

## F3 — High — Adding an option without weight wipes configured implement weight

- **File / symbol:** `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` (lines ~539-544: `else if (newOptionIds.length > 0) { stampedWeightKg = optionsAdjust.weightKg; }`), `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS`.
- **Caller chain:** `configure_machine` with `optionIds: ['precision_seed_meter']` and no `implementWeightKg` on a planter stamped 2800 kg → `stampedWeightKg = 40` → `machine.configure.implementWeightKg = 40`. `crop-completion.ts` reads `effectiveWeightKg = configure.implementWeightKg ?? catalog implement_weight_kg`, so compaction collapses.
- **Before/after state:** before: `configure.implementWeightKg = 2800` (compaction weight term `min(1,2800/6000)=0.467`); after: 40 (weight term 0.0067).
- **Ledger / NAV:** option price 85000c debited to equipment/cash and full-condition value raised; NAV rises by option price while compaction loss is not priced.
- **Exact fix:** preserve the existing stamp: `stampedWeightKg = (typeof weightRaw === 'number' ? weightRaw : machine.configure?.implementWeightKg ?? 0) + optionsAdjust.weightKg`; never assign only the delta. Also keep `implementWeightKg` on the machine (not only `configure`) if any reader expects it.
- **Negative regression:** configure 2800 kg, then add `precision_seed_meter` without weight; assert `configure.implementWeightKg === 2840`, not 40.
- **Positive regression:** configure with explicit `implementWeightKg: 2800` and same option; assert `2880`.

## F4 — Medium — Fouling cannot accrue on a never-cleaned implement

- **File / symbol:** `src/farmbench/engine/machinery.ts#implementFoulingPct` (returns 0 when `lastCleanoutDay`/`lastCleanoutYearIndex` undefined), `#foulingWearUpliftPct`; `src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry`, `#implementCleaningGate`, `#implementNeedsCleaning`.
- **Caller chain:** opening/purchased planter has no cleanout stamp → `implementFoulingPct` returns 0 → `IMPLEMENT_FOULED` (`≥0.5`) unreachable; the prompt's N8/I fouling refusal cannot be triggered until the agent calls `clean_implement` once.
- **Before/after state:** before any clean: 0; after one clean: age/interval accrues and only then reaches 0.5. The gate therefore rewards cleaning before fouling exists.
- **Ledger / NAV:** first cleaning 2500c is posted even when fouling was 0; no fouling cost ever arises if the agent never cleans.
- **Exact fix:** seed a `lastCleanoutDay`/`lastCleanoutYearIndex` at acquisition (or fall back to the machine's `acquiredDay`/last worked day in `implementFoulingPct`) so fouling accrues from first use; keep `clean_implement` resetting the baseline.
- **Negative regression:** new planter, work 180+ days without cleaning; assert `implementFoulingPct` ≥0.5 and activation returns `IMPLEMENT_FOULED`.
- **Positive regression:** clean once at day 10, work 10 days; assert fouling <0.5 and activation succeeds.

## F5 — Medium — `PLANTER_UNCALIBRATED` notice omits `enablingTool`

- **File / symbol:** `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (`PLANTER_UNCALIBRATED` notice block). Compare `COMBINE_UNCALIBRATED`, which sets `enablingTool: 'calibrate_equipment'`.
- **Caller chain:** Night `applyCalibrationConsequences` pushes the notice; `get_machinery_status`/observability surfaces it. Without `enablingTool` the agent cannot resolve the corrective action directly (gate 6 requirement).
- **Before/after state:** notice data lacks `enablingTool` for planters and tyres.
- **Ledger / NAV:** none (observability only).
- **Exact fix:** add `enablingTool: 'calibrate_equipment'` (and `machineId`) to the `PLANTER_UNCALIBRATED` and `TYRES_UNCALIBRATED` notices.
- **Negative regression:** plant with uncalibrated planter, tick Night: assert notice has `enablingTool === 'calibrate_equipment'` and it resolves in `TOOL_REGISTRY`.
- **Positive regression:** calibrated planter produces no notice.

## F6 — Medium — Configured seed plate is not consumed at settlement; validation is substring-based

- **File / symbol:** `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (reads `effectData.seedPlateId`, else precision meter; reads `configure.seedPlateId` only for `precisionMeterFitted`); `src/farmbench/tools/registry-work-order-planting.ts` (`!seedPlateId.toLowerCase().includes(setupBase.toLowerCase())` → `PLATE_MISMATCH`); `src/farmbench/tools/registry/machinery-configure.ts` stamps `configure.seedPlateId`.
- **Caller chain:** `configure_machine {seedPlateId:'corn_bad'}` succeeds (no crop check) → `plant_field` without `seedPlateId` ignores the configured value (uses catalog plate/precision meter), so the configured wrong plate has no consequence. With a caller `seedPlateId: 'corn_anything'`, substring validation passes.
- **Before/after state:** `machine.configure.seedPlateId` persisted but not read by settlement; `seedPlateId:'corn_anything'` accepted.
- **Ledger / NAV:** none, but stand outcome is identical to a correct setup (no penalty), defeating N2.
- **Exact fix:** validate configured plate against the crop at `configure_machine` (or resolve `effectivePlate = callerPlate ?? calibrationSource.configure?.seedPlateId`), and validate with exact known plate ids rather than substring.
- **Negative regression:** configure `corn_anything`, then `plant_field` on corn with no explicit plate: assert `PLATE_MISMATCH` or setup penalty.
- **Positive regression:** configure `corn_standard`, `plant_field` corn: assert setup factor includes no penalty.

## F7 — Medium — Resale/collateral ignores calibration, fouling and spill history

- **File / symbol:** `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#realisticResaleValueCents`, `#withRecomputedResale`; `src/farmbench/tools/registry/machinery.ts#sell_machine` (lease/lien/in-use/sprayer hygiene checks only); `src/farmbench/tools/registry/auction.ts` (auction settlement).
- **Caller chain:** `sell_machine` → `machineSaleQuoteCents` → condition-dependent resale; no read of `calibrationDays`, `foulingPct`, `machine.spill`.
- **Before/after state:** a planter with `calibrationDays.planter` stale 2 years and `foulingPct` 0.9 sells at the same quote as a calibrated, clean planter of identical condition.
- **Ledger / NAV:** full condition quote credited; no buyer discount/refusal from history.
- **Exact fix:** extend `realisticResaleValueCents` (or `sell_machine`) with bounded discounts for calibration lapse, high fouling and unremediated spills, and refuse sale of a fouled planter pending `clean_implement`; keep the same truth in collateral valuation.
- **Negative regression:** clone a planter, foul it to 0.9 with equal condition, sell: assert quote is reduced or sale refused.
- **Positive regression:** clean/calibrate then sell: assert full condition quote.

## F8 — Medium — Expired seed has no refusal gate; only quality decay

- **File / symbol:** `src/farmbench/engine/crop-completion.ts#seedLotEstablishmentFactor` (age factor `0.97^years`, untested saved seed 0.8); `seedLotExitGate` uncalled.
- **Caller chain:** `plant_field` → `resolveSeedInventory` consumes expired lots; no `EXPIRED`/refusal code; `applyCropWorkOrderCompletion` only applies a multiplicative quality factor.
- **Before/after state:** expired lot remains plantable at reduced quality; no refusal/dock.
- **Ledger / NAV:** no disposal remediation cost/settlement.
- **Exact fix:** add a seed-lot age refusal/exit gate using the existing `seedLotExitGate` seam and post disposal costs when refused.
- **Negative regression:** plant an expired named lot: assert gate code/refusal or explicit docked settlement.
- **Positive regression:** fresh certified lot passes.

## F9 — Medium — Spill path is fuel-only; seed/fertilizer/hydraulic spill absent

- **File / symbol:** `src/farmbench/engine/machinery-system.ts#recordMachineSpill` call site (breakdown block), `#settleMachineSpills`; `src/farmbench/engine/machinery.ts#recordMachineSpill`, `#cleanMachineSpill`.
- **Caller chain:** only breakdown fuel leakage creates `machine.spill`; no public spill tool, no seed/fertilizer spill path; containment/cleanup are auto-settled at Night (not an agent action) with `get_machinery_status` enablingTool.
- **Before/after state:** no persisted seed/fertilizer spill; fuel spill has `spreadFieldId`, `workerExposed`, contained/clean once keys.
- **Ledger / NAV:** fuel spill posts `losses`/cash once; no seed/fertilizer soil/water spread cost.
- **Exact fix:** add explicit `record_machine_spill`/`clean_machine_spill` (or extend the breakdown seam) for seed/fertilizer/hydraulic kinds with bounded litres, containment cost, field residue effect and operator exposure; keep per-onset once keys.
- **Negative regression:** spill 50 kg seed on field: assert record, soil/water share, cleanup cost once, refusal at planting from contaminated residue.
- **Positive regression:** contained spill with cleanup posts exactly once.

## F10 — Low — Compaction carryover helper unused for state

- **File / symbol:** `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover`; called only from `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts`.
- **Caller chain:** no write path applies the 0.9/yr decay to `FieldState.compaction`; compaction is immutable across years.
- **Before/after state:** field compaction persists unchanged (no silent reset; but also no modeled decay).
- **Ledger / NAV:** yield penalty `compactionYieldFactor = max(0.75, 1 − compaction*0.6)` remains forever.
- **Exact fix:** decide whether to apply decay at year rollover in a persisted field mutation, or relabel the alert as an advisory only; either way document the intended behaviour.
- **Negative regression:** raise compaction to 0.4, roll to next year: assert the chosen invariant (decay 0.36 or unchanged 0.4) and no accidental reset to 0.
- **Positive regression:** freshly tilled field stays 0.

## F11 — Low — `SERVICE_DUE` names the tool only in prose

- **File / symbol:** `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` (`code: 'SERVICE_DUE'`, `message ... use schedule_maintenance`), no structured `enablingTool`.
- **Ledger / NAV:** none.
- **Exact fix:** add `enablingTool: 'schedule_maintenance'` to the notice; also `enablingTool: 'calibrate_equipment'` / `'clean_implement'` in related notices.
- **Negative regression:** overdue planter Night notice has resolvable `enablingTool`.
- **Positive regression:** serviced planter has no `SERVICE_DUE`.

## F12 — Low — Raw `configure.implementWeightKg` can still be supplied by caller above physical catalog weight

- **File / symbol:** `src/farmbench/tools/registry/machinery-configure.ts` (`MACHINE_PHYSICS_BOUNDS.maxImplementWeightKg` 20000) and `src/farmbench/engine/crop-completion.ts` (`effectiveWeightKg` reads stamped value first).
- **Caller chain:** `configure_machine {implementWeightKg: 20000}` on a 2800 kg planter persists 20000 → compaction weight term capped at 1 and fuel uptake `min(0.15, 20000/200000)=0.10`.
- **Ledger / NAV:** no gate refuses the value; fuel/compaction consequences are callers' choice.
- **Exact fix:** clamp `configure.implementWeightKg` to catalog `implement_weight_kg + option/ballast delta` or a documented tolerance; flag a mismatch in `preWorkQuote`.
- **Negative regression:** configure 20000 kg; assert rejection or clamped stamp within catalog+options bound.
- **Positive regression:** configure 2800 kg; assert accepted.
