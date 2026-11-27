# Findings and fixes — flower cutter

Ranking: **Critical 4, High 5, Medium 3, Low 1** (13 findings). Every finding is **source-verified** from the current tree; none is runtime-probed. "Fix" names the exact file/symbol to change; each finding carries a positive scenario (fixed behavior succeeds) and a negative scenario (guard fails safely). No source file was modified by this audit.

## Critical

### FCUT-01 — No `flower_cutter` catalog row and no flower-cut operation
`src/farmbench/catalog/data/equipment.json:709-739` ends its implement list with `forage_cutter`; there is no `flower_cutter` row. `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS:8` enumerates 19 operations with no `cut_flowers` or `cut_stems`. `parseEquipmentCatalog:176` therefore cannot load the entity and `machineryToolEntries:690` cannot expose it.
- **Fix:** add one row in `src/farmbench/catalog/data/equipment.json` (after the `forage_cutter` block) with `id:'flower_cutter'`, `name:'Flower cutting implement'`, `kind:'implement'`, `mount:'tractor'`, `required_power_hp`, `working_width_m`, a `stem_cut_rate` literal, `capabilities:['cut_flowers','cut_stems']`, `crop_scope:['cut_flowers','sunflower_flowers']`, and a `purchase_price_cents`/`used_price_cents`/`lease_cents_per_month` triplet with `lead_time_days:7`; add `'cut_flowers'` and `'cut_stems'` to `EQUIPMENT_OPERATIONS:8` and verify the uniqueness/orphan checks in `parseEquipmentCatalog:176`.
- **Positive scenario:** catalog load yields exactly one row whose scope is the two-literal array, and `buy_machine({equipmentId:'flower_cutter'})` resolves it once.
- **Negative scenario:** a duplicate id or a generic `crop_scope:'any'` fails catalog validation with a named error and no fleet mutation.

### FCUT-02 — Flower crops are not in the closed crop vocabulary
`src/farmbench/catalog/schemas.ts#CROP_IDS:43` lists 15 crops; `cut_flowers` and `sunflower_flowers` are absent, while oilseed `sunflower` is present. No catalog row, field stand or lot can carry the flower identity, so the cutter's exact scope cannot be expressed or validated.
- **Fix:** add both ids to `CROP_IDS:43`, ship `src/farmbench/catalog/data/crops/cut_flowers.json` and `sunflower_flowers.json`, load them through `src/farmbench/catalog/crops.ts#loadCropCatalog:11`, and keep the oilseed `sunflower` row distinct (no alias that folds flower stems into oilseed bushels).
- **Positive scenario:** a flower crop row loads with a bunch/stem unit and resolves in `CROP_IDS` for planting and cutting.
- **Negative scenario:** an oilseed `sunflower` cut order on the flower cutter is refused with `CROP_SCOPE_MISMATCH` and posts no cash.

### FCUT-03 — No flower-cut work-order operation or crew qualification mapping
`src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16` has no flower cut; `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION:234` maps 18 operations to specialties but none to a flower cut. `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES:29` has no cutting specialty. The scheduler cannot create, bind or qualify the work.
- **Fix:** add `'cut_flowers'` to `WORK_ORDER_OPERATIONS:16`; add a `flower_cutter` entry to `WORKER_SPECIALTIES:29` with a published `minSkill`; map `cut_flowers → flower_cutter` in `SPECIALTY_FOR_OPERATION:234`; extend `workerSkillFactor:1114` to scale the cut rate/grade, and make `operatorQualifiedForOperation:270` refuse an unqualified hand.
- **Positive scenario:** a `cut_flowers` work order binds a rested, skilled cutter and the scheduler books the cut.
- **Negative scenario:** a `machine_operator` with no cutting specialty is refused with `NO_QUALIFIED_CREW`; the order queues with `activate_work_order` and no hours or cash move.

### FCUT-04 — No combine/mower fallback refusal for a stem cut
`src/farmbench/engine/machinery.ts#checkMachineConfigure:701` validates configuration/options and `#headerCoversCrop:797` validates grain header coverage; neither has a flower-cut branch. `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict:95` can refuse incompatible implements for known operations but cannot refuse a substitute for an operation that does not exist.
- **Fix:** in `checkMachineConfigure:701` and `headerCoversCrop:797`, require catalog `kind`/`crop_scope` to match `['cut_flowers','sunflower_flowers']` when `operation==='cut_flowers'`, returning `IMPLEMENT_INCOMPATIBLE` for `combine`, `corn_header` or a generic `mower`; bind the same check in `machineCapabilityVerdict:95` so activation cannot bypass it.
- **Positive scenario:** only the catalog `flower_cutter` binds to a cut work order and completes the cut.
- **Negative scenario:** substituting a combine or forage mower is refused with `IMPLEMENT_INCOMPATIBLE` at order creation and again at activation, with no state change.

## High

### FCUT-05 — No per-cut hours are booked
`src/farmbench/engine/labor-system.ts#dailyLaborCycle:134` and `src/farmbench/engine/labor.ts#updateWorkerDay:112` advance real fatigue and pay, but `HOURS_PER_ORDER_PHASE_TICK:295` is a flat per-tick constant; no stem-rate/acreage calculation feeds a flower cut, so the advertised per-cut labour bill is zero.
- **Fix:** derive `cutHours = acres / (stemCutRate × machineWorkRateFactor)` and feed them into `dailyLaborCycle:134`/`updateWorkerDay:112`; bound them by `OWNER_OPERATOR_BANDS:289` and the daily shift cap; echo `fatigueGainForHours:104` per cut and post through `settleWorkerPay:169`/`ownerLaborCostCents:414` once.
- **Positive scenario:** a four-window flower season books positive, bounded hours and a single wage posting per cut period.
- **Negative scenario:** a cut with no qualified crew or over-shift hours queues instead of completing, with zero hours and zero cash posted.

### FCUT-06 — Seven-day acquisition path has no flower target
`buyMachine:53` and `leaseMachineCostCents:107` are live and catalog-driven; with no catalog row there is no price, no lead time and no unique asset. A late order cannot be rejected with a specific reason because no order is possible.
- **Fix:** after FCUT-01, add a `LATE_ORDER` branch in the machinery buy/lease handlers that computes `availableDay` from `lead_time_days` and refuses orders whose available day exceeds the horizon, returning `requiredDay`, `leadTimeDays` and `enablingTool` without debiting cash.
- **Positive scenario:** an order placed before the lead cutoff posts cash once and emits a `MACHINE_DELIVERED` Night notice.
- **Negative scenario:** an order after the cutoff returns `LATE_ORDER`, debits nothing and creates no asset or lease schedule.

### FCUT-07 — Bloom/rain/cooler gates never reach observation
`src/farmbench/engine/observe.ts#buildObservation:2280` publishes weather and work orders generically; no bloom stage, rain-on-open-bloom, forecast hold or cooler capacity is present for a flower decision.
- **Fix:** add a flower-cut observation block in `buildObservation:2280` sourced from field crop stand stage, `weather.ts#forecastWeather`, `weatherWearMultiplier:152` and `storageCapacityAvailable:371`, with `tool`/`requires` labels for `activate_work_order` and `cool_bunches`.
- **Positive scenario:** before commitment the agent sees bloom window, rain risk, per-cut hours and the next enabling tool.
- **Negative scenario:** a rain forecast or full cooler produces a blocking notice and no cut is booked.

### FCUT-08 — No crop-completion effect for a stem cut
`applyCropWorkOrderCompletion:2394` and `applyFieldOperationCompletion:1203` settle known operations; `harvestToInventory:538` mints grain/produce lots, not florist-graded bunch lots.
- **Fix:** add a `cut_flowers` effect branch in `applyCropWorkOrderCompletion:2394` that stamps cut number, stem quality and grade on a uniquely identified bunch lot, reuses `harvestToInventory:538` only for the quantity conversion, and refuses out-of-scope crops.
- **Positive scenario:** a completed cut creates one bunch lot with grade and cut stamp that survives `runTick:80`.
- **Negative scenario:** a cut order on corn or oilseed sunflower is refused with `CROP_SCOPE_MISMATCH` and creates no lot.

### FCUT-09 — No cooler capacity gate on cut intake
`storageCapacityAvailable:371` and `storedQuantityInStructure` bound produce by lot unit; there is no bunch unit and `binEntryAllowed:991` is a confined-space safety procedure, not an intake gate. A full cooler cannot block a cut.
- **Fix:** thread `storageCapacityAvailable:371` into the cut completion path with a `bunches` unit; return `COOLER_FULL` with an `enablingTool` and keep the un-cut stand intact.
- **Positive scenario:** a partially full cooler accepts only the remaining bunch count and the rest of the field stays standing.
- **Negative scenario:** a full cooler refuses intake without minting a lot, posting cash or completing the order.

## Medium

### FCUT-10 — No cut-height/blade calibration kind
`src/farmbench/engine/calibration.ts#CALIBRATION_KINDS:45` is a closed list with no flower cut-height/blade setting; `machinery-system.ts#applyCalibrationConsequences:931` handles known kinds only.
- **Fix:** add a `flower_cut_height` kind with an engine-hours/day interval and a priced consequence in `applyCalibrationConsequences:931`; disclose a breach in `buildObservation:2280` before acreage is cut.
- **Positive scenario:** a tolerated cut height preserves stem grade and posts the published setup charge once.
- **Negative scenario:** a breach outside tolerance posts a disclosed quality loss and warns before cutting.

### FCUT-11 — Exported schemas admit no flower-cut arguments
`src/farmbench/tools/registry.ts#exportToolSchemas:802` projects generated schemas from `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226`; no cutter id, stem rate, scope or cut-height key exists.
- **Fix:** add `equipmentId`, `cropScope`, `stemCutRate` and `cutHeightCm` keys (and snake_case aliases via `registry-types.ts#normalizeToolArgKeys:325`) to the affected machinery/work-order entries, or hand-write `inputSchema` on those entries.
- **Positive scenario:** a native tool caller can send the documented cut arguments from the exported schema and validation passes.
- **Negative scenario:** a misspelled key fails `validateToolArgs:39` with a specific `VALIDATION_ERROR`.

### FCUT-12 — Generic lay-up/service/repair paths have no flower instance
`applyMachineLayUp:1541`, `runScheduledMaintenance:1724`, `repairToolEntries:41` and `coldStartFailureRisk:1307` are live for catalog machines only; no cutter state exists, and no un-lay activation path is documented for flowers.
- **Fix:** after FCUT-01, extend `machineCapabilityVerdict:95` to refuse a laid-up cutter with `MACHINE_LAID_UP`/`unlay_machine`, add that tool in `machinery-logistics.ts`, and verify service/repair debits against the new catalog basis with a two-season test.
- **Positive scenario:** a laid-up cutter cannot be hitched; `unlay_machine` restores it without refunding the fee.
- **Negative scenario:** re-calling lay-up in the same year returns `ALREADY_LAID_UP` and posts no second charge.

## Low

### FCUT-13 — Design-doc citations drift from current source locations
`lat.md/machinery-labor.md:11` and sibling docs name machinery helpers whose current definitions have moved (for example `applyMachineWear` is now at `machinery.ts:232`, `buildObservation` at `observe.ts:2280`). The docs contain no flower text, so the drift cannot supply the missing entity.
- **Fix:** documentation owner updates `lat.md/machinery-labor.md` to the current symbol locations and adds the flower cutter only when implemented; this audit does not modify `lat.md/`.
- **Positive scenario:** doc links resolve to the named symbols after the flower implementation lands.
- **Negative scenario:** a reader following an old line number finds no flower behavior and reports the absence instead of assuming a hidden loop.
