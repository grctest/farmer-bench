# Findings and fixes — forage cutter/mower

Ranking: **Critical 1, High 5, Medium 6, Low 3** (15 findings). Every finding is source-verified; none is runtime-probed. "Fix" names the exact file/symbol to change; each finding carries a positive scenario (fixed behavior succeeds) and a negative scenario (guard fails safely).

## Critical

### FC-01 — No-kind calibration mints free condition and NAV
`calibrate_equipment` without `kind` applies `withRecomputedResale(candidate, condition+1)` with no ledger post and no once-per-day guard. Repeating with fresh `callId`s walks a cutter from condition 58 to 100 and inflates `resaleValueCents`/NAV by ~265,000¢ on a 630,000¢ used unit. Core-loop money mint.
- **Fix:** `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` — delete the `kindRaw.length===0` branch; require `kind` and return `VALIDATION_ERROR` otherwise. If a legacy touch-up is retained, route it through `src/farmbench/engine/effects.ts#applyEffects` with a priced `repairs`/`cash` posting and a per-machine-per-day stamp in `MachineState.calibrationDays`.
- **Positive scenario:** `calibrate_equipment({machineId})` with no kind returns `VALIDATION_ERROR`; condition, resale and NAV unchanged; with `kind:'tyres'` the calibration stamp and worker-hour charge land once.
- **Negative scenario:** 40 calls with varying `callId` cannot raise condition above its starting value without a matching ledger debit; NAV is unchanged across the sequence.

## High

### FC-02 — Cutter `harvest` operation is unreachable on its own crop scope; failures are queued
`machineCapabilityVerdict` requires a catalog `header`/`specialist` whose `crop_scope` covers the crop for `harvest_crop` orders. No catalog implement covers `alfalfa` or `cover_mix`. `maybeActivateCropWorkOrder` then converts the failure into `QUEUED` rather than refusing, so the order is stranded until auto-cancel.
- **Fix:** `src/farmbench/engine/scheduler/machine-capability.ts#harvestImplementCoversCrop` — accept `kind==='mower'` when the implement's `crop_scope` covers the crop and it advertises `harvest`; in `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` return a specific `CROP_SCOPE_MISMATCH` for out-of-scope crops instead of queueing.
- **Positive scenario:** a `harvest_field` work order for alfalfa activates on the cutter and settles an alfalfa lot.
- **Negative scenario:** a `harvest`/`mow_forage` order for corn, soybean or potato on the cutter is refused with `CROP_SCOPE_MISMATCH`, no order is persisted, and no cash or condition changes.

### FC-03 — Early-cut premium and dry-window advisory have no live callers
`FORAGE_EARLY_PREMIUM=1.08`, `foragePriceFactor`, `forageGradeAfterRain` and `forageCutWindow` are never called. `baleForage` prices solely from `qualityPct`, so the cutter's headline 1.08 premium cannot reach lot value, `sell_forage` cash or NAV.
- **Fix:** wire `src/farmbench/engine/harvest.ts#foragePriceFactor` into `src/farmbench/engine/forage.ts#baleForage` using `cutDay` vs the cutting window and `rainHits>0`; publish the factor and `src/farmbench/engine/forage.ts#forageCutWindow` result through `src/farmbench/engine/observe.ts#buildObservation` with the next enabling tool; feed `rainDamagePct` into `src/farmbench/engine/crop-quality.ts#alfalfaForageQuality` at `src/farmbench/engine/crop-completion.ts:905`.
- **Positive scenario:** a day-0 dry alfalfa cut mints a lot priced at 1.08× the delayed baseline, and observation discloses the premium and dry window before commitment.
- **Negative scenario:** a delayed or rained-on cut prices strictly below the day-0 dry cut, and the observation warns to defer mowing when the 3-day forecast has rain.

### FC-04 — Laid-up cutter can still be hitched; no un-lay transition
`laidUp` is stamped by `lay_up_machine`/`applyMachineLayUp` but never read by `machineCapabilityVerdict` or the scheduler, and no code sets it back to false. The advertised "cannot be hitched without an activation path" is absent.
- **Fix:** `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` — reject with `MACHINE_LAID_UP` and `enablingTool:'unlay_machine'` when `machine.laidUp===true && machine.layUpYearIndex===clock.yearIndex`; add an `unlay_machine` entry in `src/farmbench/tools/registry/machinery-logistics.ts` clearing `laidUp`/`layUpRequested` without refunding the 8,500¢; clear year-stale `laidUp` in `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`.
- **Positive scenario:** after lay-up, `activate_work_order` refuses with `MACHINE_LAID_UP`; `unlay_machine` succeeds and the cutter binds to a new order.
- **Negative scenario:** re-calling `lay_up_machine` in the same year returns `ALREADY_LAID_UP` and posts no second 8,500¢ charge; cold exposure stays suppressed while laid up.

### FC-05 — `cover_mix` mow silently no-ops despite catalog scope
`FORAGE_CROPS` contains only `alfalfa`; `applyForageWorkOrderCompletion` returns unchanged state when `isForageCropId` is false, and `manage_forage` rejects `cover_mix` at creation (`UNKNOWN_PRODUCT`).
- **Fix:** add a `cover_mix` profile to `src/farmbench/engine/forage.ts#FORAGE_CROPS` (yield/quality bands) so `beginForageCut` accepts it, or route `cover_mix` mow completion to `src/farmbench/engine/crop-operations.ts#applyCoverTermination` and emit a blocking notice instead of a silent no-op.
- **Positive scenario:** a `cover_mix` mow order creates a windrow, later bales or terminates with biomass N, and `manage_forage status` reports it.
- **Negative scenario:** an out-of-scope `corn` mow is refused with a specific code and no windrow or inventory is created.

### FC-06 — Storage capacity does not gate forage cutting/baling
`storageCapacityAvailable` is called only by grain storage tools; `baleForage` mints unlimited `hay` lots with no capacity check and no `STORAGE_FULL` blocker.
- **Fix:** add capacity binding in `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` / `src/farmbench/engine/forage.ts#baleForage` using `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` against the chosen `storageId` structure capacity; return `STORAGE_FULL` with `enablingTool` (e.g. `manage_storage`/`build_structure`) and keep the windrow intact.
- **Positive scenario:** baling stops at remaining capacity and the surplus windrow remains ready with a disclosed next tool.
- **Negative scenario:** a full store refuses the bale order without minting a lot, posting storage cost or completing the order.

## Medium

### FC-07 — Late lead-time acquisition is not rejected
`buy_machine`/`lease_machine` compute an `availableYearIndex/availableDay` past the horizon with no `LATE_ORDER` code, so an order after day 358 silently delivers next year.
- **Fix:** `src/farmbench/tools/registry/machinery.ts` buy/lease handlers — after `equipmentLeadTimeDays`, if `availableOrdinal > horizonEndAbsoluteDay` return `LATE_ORDER` with `requiredDay`, `leadTimeDays` and `enablingTool`.
- **Positive:** an order placed early enough stamps a same-year available day and the Night `MACHINE_DELIVERED` notice.
- **Negative:** a late order returns `LATE_ORDER`, debits no cash and creates no asset/lease schedule.

### FC-08 — `LEASED_MACHINE` auction guard is dead
`machinery-auction.ts:44` checks `machine.leased===true`, but the lease handler never stamps that field (only the response `data` carries `leased:true`). `sell_machine` has no equivalent guard.
- **Fix:** stamp `leased:true` on the machine created in `src/farmbench/tools/registry/machinery.ts#lease_machine`; add the same guard to `sell_machine`; clear it on termination/expiry path.
- **Positive:** a leased cutter cannot be listed or sold until the lease release path clears the flag.
- **Negative:** attempting to auction a leased cutter returns `LEASED_MACHINE` with no listing or ledger change.

### FC-09 — No mower settings; combine-loss path can hit a mower
`CALIBRATION_KINDS` has no mower kind and `applyCalibrationConsequences` handles only spray/plant/tyres. `applyCombineLoss` keys on `operation==='harvest'` only, so a cutter with `calibrationDays` doing a harvest order can take combine rotor/dockage loss on lot `L-<order>`.
- **Fix:** add a `mower` kind in `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` with intervals/settings (cutting height, conditioner, windrow width) and a consequence in `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`; gate `applyCombineLoss` on the bound machine's catalog `kind==='combine'`.
- **Positive:** a genuine cutting-height tolerance breach posts a disclosed quality loss and `MOWER_UNCALIBRATED` notice before acreage is cut.
- **Negative:** a calibrated cutter takes no combine loss; a combine on corn still does.

### FC-10 — Out-of-scope crop checks are conditional/soft for mow, rake and terminate
`headerCoversCrop` is consulted only when `headerId` is supplied and `effectData.kind==='harvest_crop'`; `terminate_crop` passes no catalog context, so activation is neutral.
- **Fix:** in `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` check the bound machine's catalog `crop_scope` for all of `harvest`, `mow_forage`, `rake_forage`, `terminate_cover`; thread `context.catalog` through `src/farmbench/tools/registry/field-work.ts:343#terminate_crop`.
- **Positive:** all four cutter operations bind only on alfalfa/cover_mix fields.
- **Negative:** a corn/soybean/potato order on the cutter is refused with `IMPLEMENT_INCOMPATIBLE` and no state change.

### FC-11 — Cold exposure requires the fuel regime
`applyMachineColdExposure` returns unchanged when `fuelTankL===undefined`, so a cutter with `fuel_capacity_l:null` that was never refuelled escapes all winter condition loss.
- **Fix:** `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` — apply exposure to every non-laid-up machine; derive `coldStartRisk` from `winterDiesel`/freezing regardless of tank; keep the 6-night cap.
- **Positive:** an unstored, unrefuelled cutter loses up to 8%/night for 6 nights with `MACHINE_COLD_EXPOSURE` notices.
- **Negative:** a laid-up cutter takes zero exposure; after 6 nights exposure stops.

### FC-12 — Scheduled service cost and due gating drift from the advertised rule
`runScheduledMaintenance` charges `max(repairQuote(fullConditionValue, deficit)+12000, 2% purchase+12000)` and restores condition to 100 whenever invoked, regardless of `machineServiceOverdue`.
- **Fix:** `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` — gate on `machineServiceOverdue(machine)`; post exactly `machineMaintenanceCostCents(machine)` (2% + 12,000¢) for routine service; route any condition restoration through a priced repair quote.
- **Positive:** a cutter at 0 hours until service is charged 2% + 12,000¢ exactly and reset; a cutter with hours remaining is not serviced.
- **Negative:** an early `schedule_maintenance` call leaves condition/hours unchanged and posts no cash.

## Low

### FC-13 — Resale basis drift and hazard-cap documentation split
`applyMachineColdExposure` recomputes resale as `fullConditionValue×condition/100`, bypassing `realisticResaleValueCents`; `breakdownHazard` caps at 0.25 while the 0.6 cap lives only in `machinery-system.ts:216`.
- **Fix:** replace the cold-exposure resale write with `withRecomputedResale(machine, condition)` (`src/farmbench/engine/machinery.ts#withRecomputedResale`); document the two-tier cap in `src/farmbench/engine/machinery.ts#breakdownHazard` and `lat.md/machinery-labor.md` (by the documentation owner, not this audit).
- **Positive:** cold loss, sale quote and NAV all use one appraisal basis.
- **Negative:** no machine's NAV exceeds its realized sale basis after a freeze.

### FC-14 — Exported schemas do not declare several handler keys
`buy_machine` (`used`, `options`, `financed`), `lease_machine` (`options`), `refuel` (`litres`, `grade`, `source`) and `configure_machine` (`options`) rely on `additionalProperties:true` rather than declared properties/aliases in generated fallback schemas.
- **Fix:** add these keys and snake_case aliases to `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` / `COMMON_TOOL_ARG_KEYS`, or hand-write `inputSchema` on the affected entries in `src/farmbench/tools/registry/machinery.ts` and `machinery-logistics.ts`.
- **Positive:** a native tool caller can send `used:true`, `options:[...]`, `litres:60` from the exported schema and validation passes.
- **Negative:** a misspelled key is rejected by validation with a specific `VALIDATION_ERROR` instead of being silently ignored.

### FC-15 — Stale repair fields after return to service
`completeReadyRepairs` strips `readyTick/partsStatus/workshopJobId/expressRequested` but keeps `repairTimeDays`/`repairVendor`, so `get_machinery_status` can show a repair vendor for an in-service cutter.
- **Fix:** `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` — also strip `repairTimeDays` and `repairVendor` when clearing downtime.
- **Positive:** status shows no repair fields once the cutter is back in service.
- **Negative:** a machine whose `readyTick` has not elapsed still reports its downtime and vendor.
